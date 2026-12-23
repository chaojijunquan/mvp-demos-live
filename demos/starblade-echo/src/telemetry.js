import { ENEMIES } from './constants.js';

const rounded = n => Math.round(n * 1000) / 1000;
const firstNames = { hit: 'first_hit', kill: 'first_kill', wave_clear: 'wave_clear',
  player_damage: 'player_damage', dash: 'first_dash', slash: 'first_slash',
  telegraph: 'first_warning', victory: 'victory', defeat: 'defeat' };

export function installTelemetry(target, readState, hasAudio) {
  let events = [], first = new Map(), errors = 0;
  let intervals = [], totalMs = 0, recording = false;
  function recordFrame(ms) {
    if (!recording || !(ms > 0) || !Number.isFinite(ms)) return;
    intervals.push(ms);
    totalMs += ms;
  }
  function recordEvent(event) {
    if (event.type === 'start') {
      events = [];
      first = new Map();
      intervals = [];
      totalMs = 0;
    }
    if (event.type === 'wave_start') recording = true;
    if (['wave_clear', 'defeat', 'victory'].includes(event.type)) recording = false;
    const row = { ...event, time_s: rounded(event.time_s) };
    events.push(row);
    if (events.length > 1024) events.shift();
    const key = firstNames[row.type];
    if (key && !first.has(key)) first.set(key, { ...row, name: key, scene: 'arena-' + row.wave });
  }
  function getFrameStats() {
    const count = intervals.length;
    if (!count) return { fps_avg: 0, frame_time_p95_ms: 0, frames: 0 };
    const sorted = intervals.slice().sort((a, b) => a - b);
    return { fps_avg: rounded(1000 * count / totalMs), frame_time_p95_ms: rounded(sorted[Math.ceil(count * 0.95) - 1]), frames: count };
  }
  function combatStats(s) {
    return { final_score: s.score, rank: s.rank, flawless_waves: s.flawlessWaves, boss_phase: s.bossPhase,
      pylons: s.pylons.map(({ x, y, charge, cd }) => ({ x, y, charge, cooldown_s: rounded(cd) })),
      upgrades: [...s.upgrades], last_damage_source: s.lastDamageSource, death_cause: s.deathCause,
      endless_mode: s.endless, best_score: s.records.best_score, score_parts: { ...s.points }, combo_max: s.comboMax, combo_step: s.player.comboStep,
      hitstop_count: s.feedback.count, hitstop_remaining_ms: rounded(s.feedback.remaining * 1000), buffered_inputs: s.bufferedInputs, reduced_effects: s.reducedEffects,
      wave_clear_buffer: rounded(s.clearTime), waves_cleared: s.wavesCleared };
  }
  function getSnapshot() {
    const s = readState(), p = s.player;
    const entities = [...s.enemies, ...s.bullets].map(({ id, type, x, y, hp, maxHp, state, timer, facing, attack, cause }) =>
      ({ id, type, x: rounded(x), y: rounded(y), hp, maxHp: maxHp ?? hp, state, remaining_s: rounded(timer || 0), facing: rounded(facing), attack: attack ?? null, cause: cause ?? null, telegraph: state === 'telegraph' ? rounded(timer) : 0 }));
    const warnings = s.enemies.filter(e => e.state === 'telegraph').map(e => ({
      id: e.id, type: e.type, x: rounded(e.x), y: rounded(e.y), facing: rounded(e.facing),
      attack: e.attack, targetX: rounded(e.targetX), targetY: rounded(e.targetY), remaining_s: rounded(e.timer),
      radius: ENEMIES[e.type].blastRadius || ENEMIES[e.type].radius,
    }));
    return { readonly: true, coords: 'world-960x540', mode: s.mode, scene: s.wave ? 'arena-' + s.wave : 'hangar',
      ...combatStats(s), score: s.score, wave: s.wave, combo: s.combo, player: { x: rounded(p.x), y: rounded(p.y),
        hp: p.hp, maxHp: p.maxHp, shield: p.shield, slashRadius: p.slashRadius, energy: p.energy, focus_s: rounded(p.focusTime), facing: rounded(p.facing), dashCd: rounded(p.dashCd) }, entities, warnings };
  }
  const api = Object.freeze({
    getSnapshot, getEvents: () => structuredClone(events), getFrameStats,
    getSummary() {
      return { readonly: true, ...combatStats(readState()), first_events: structuredClone([...first.values()]), error_count: errors, has_audio: Boolean(hasAudio()), ...getFrameStats() };
    },
  });
  Object.defineProperties(target, {
    render_game_to_text: { value: () => JSON.stringify(getSnapshot()) },
    __PLAYTEST_TELEMETRY__: { value: api },
  });
  // Private writers stay in the main module's closure.
  return { recordEvent, recordFrame, recordError() { errors++; } };
}
