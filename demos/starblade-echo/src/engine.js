import { WORLD, PLAYER, ENEMIES, WAVES, STRIKES, CLEAR_TIME, BOSS_CLEAR_TIME, BOSS_FAN, volleyAngles } from './constants.js';

import { FeedbackDirector, IMPACT, HIT_FLASH, knockback } from './feedback.js';

import { equip, choicesFor, inSector, slashBuild, advanceCrescents, focusOnDodge, dashExit, level, slashTiming } from './upgrades.js';
import { rankRun, createRecords } from './storage.js';

const TAU = Math.PI * 2;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const rangeTo = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

function confine(body, radius, top = WORLD.hud) {
  body.x = clamp(body.x, WORLD.margin + radius, WORLD.width - WORLD.margin - radius);
  body.y = clamp(body.y, top + radius, WORLD.height - WORLD.margin - radius);
}

function move(body, angle, distance) {
  body.x += Math.cos(angle) * distance;
  body.y += Math.sin(angle) * distance;
}

function initialState() {
  return {
    mode: 'title', wave: 0, elapsed: 0, score: 0, combo: 0, comboTime: 0, kills: 0,
    enemies: [], bullets: [], choices: [], upgrades: [], comboMax: 0, bufferedInputs: 0, clearTime: 0,
    pack: 0, reserves: null, waveStart: 0, bossPhase: 0, endless: false, wavesCleared: 0,
    flawlessWaves: 0, tookDamage: false, rank: null, lastDamageSource: null, deathCause: null,
    points: { kills: 0, combo: 0, flawless: 0 }, crescents: [],
    pylons: [290, 670].map(x => ({ x, y: 297, radius: 18, charge: 0, cd: 0 })),
    player: { shield: 0, energy: 0, focusTime: 0, focusTriggered: false,
      x: 480, y: 295, hp: PLAYER.hp, maxHp: PLAYER.hp, facing: 0, invul: 0,
      speed: PLAYER.speed, slashRadius: PLAYER.slashRadius, slashCd: 0, slashTime: 0,
      comboStep: 0, chainTime: 0, slashArc: STRIKES[0].arc, slashAngle: 0, slashSide: 1, dashTime: 0, dashCd: 0, dashAngle: 0,
      dashCooldown: PLAYER.dashCooldown, trail: [],
    },
  };
}

// The only gameplay command is a frame of player input. Observers receive copies.
export function createEngine({ rng = Math.random, onEvent = () => {}, reducedEffects = false, records = createRecords() } = {}) {
  let s = initialState();
  let nextId = 1, feedback = new FeedbackDirector();
  let pending = { slash: false, dash: false };

  function emit(type, data = {}) {
    if (type === 'resonance') feedback.pulse('kill');
    onEvent({ type, time_s: s.elapsed, wave: s.wave, ...data });
  }

  function spawn(type, angle) {
    const spec = ENEMIES[type];
    const extraHp = s.endless ? Math.ceil((s.wave - 6) * spec.hp * .10) : 0;
    return { id: nextId++, type, x: 480 + 340 * Math.cos(angle), y: 295 + 183 * Math.sin(angle),
      hp: spec.hp + extraHp, maxHp: spec.hp + extraHp, state: 'approach', timer: 0, flash: 0,
      facing: angle + Math.PI, orbit: nextId % 2 ? 1 : -1, targetX: 480, targetY: 295,
      attackIndex: 0, attack: null, phase: type === 'boss' ? 1 : 0 };
  }

  function deploy(roster) {
    const types = Object.entries(roster).flatMap(([type, count]) => Array(count).fill(type));
    const rotation = rng() * TAU;
    s.enemies.push(...types.map((type, i) => spawn(type, rotation + (i + rng() * .25) * TAU / types.length)));
    s.pack++;
    emit('formation', { pack: s.pack });
  }

  function startWave() {
    s.mode = 'playing';
    s.wave++;
    s.waveStart = s.elapsed;
    s.pack = 0;
    s.tookDamage = false;
    s.bossPhase = s.wave === WAVES.length ? 1 : 0;
    pending = { slash: false, dash: false };
    s.choices = []; s.bullets = []; s.enemies = []; s.crescents = [];
    Object.assign(s.player, { x: 480, y: 295, invul: 0, dashTime: 0, dashCd: 0, slashTime: 0,
      slashCd: 0, comboStep: 0, chainTime: 0, focusTime: 0, focusTriggered: false, trail: [] });
    const roster = WAVES[Math.min(s.wave, 5) - 1];
    if (s.endless) {
      const extra = Math.min(5, Math.floor((s.wave - 7) / 2));
      s.reserves = { stalker: 3 + extra, pulse_mine: 2, crusher: 1 + extra };
      deploy({ ...roster, stalker: roster.stalker + extra });
    } else {
      s.reserves = s.wave >= 3 && s.wave <= 5 ? { stalker: s.wave - 1, pulse_mine: s.wave >= 4 ? 2 : 1, crusher: s.wave >= 4 ? 1 : 0, orbiter: 1 } : null;
      deploy(WAVES[s.wave - 1]);
    }
    emit('wave_start');
  }

  function settle(mode) {
    s.mode = mode;
    s.player.focusTime = 0;
    pending = { slash: false, dash: false };
    s.rank = rankRun(s.score, s.wavesCleared, s.flawlessWaves, s.comboMax);
    records.finish(s, mode === 'victory');
    emit(mode, { rank: s.rank, score: s.score });
    emit('rank', { rank: s.rank });
  }

  function finishWave() {
    s.wavesCleared++;
    const bonus = s.tookDamage ? 0 : 90 + 20 * s.wave;
    if (bonus) { s.flawlessWaves++; s.score += bonus; s.points.flawless += bonus; }
    emit('wave_clear', { points: bonus });
    if (s.wave === WAVES.length && !s.endless) { settle('victory'); return; }
    s.mode = 'upgrade';
    s.choices = choicesFor(s);
  }

  function choose(index) {
    const upgrade = s.choices[index];
    if (!upgrade) return;
    equip(s, upgrade);
    emit('upgrade', { upgrade });
    startWave();
  }

  function warn(e, attack, duration) {
    e.state = 'telegraph'; e.timer = duration; e.windup = duration;
    e.attack = attack; e.warnedAt = s.elapsed;
    e.facing = angleTo(e, s.player); e.targetX = s.player.x; e.targetY = s.player.y;
    emit('telegraph', { id: e.id, enemy: e.type, attack, x: e.x, y: e.y, duration });
  }

  function hitGroup(targets, power, origin, cause, heavy) {
    let strongest = null;
    for (const enemy of targets) {
      if (enemy.hp <= 0 || !s.enemies.includes(enemy)) continue;
      const boss = enemy.type === 'boss';
      if (boss && enemy.attack === 'shift' && enemy.state === 'telegraph') continue;
      const hpFloor = boss && enemy.phase === 1 ? Math.floor(enemy.maxHp / 2) : 0;
      const damage = Math.min(power, enemy.hp - hpFloor);
      if (damage <= 0) continue;
      enemy.hp -= damage;
      const phaseBreak = boss && enemy.phase === 1 && enemy.hp === hpFloor;
      const last = !s.reserves && !s.enemies.some(other => other.hp > 0);
      const tier = phaseBreak || (!enemy.hp && (last || boss)) ? 'finisher'
        : !enemy.hp ? 'kill' : heavy ? 'heavy' : 'light';
      const direction = rangeTo(origin, enemy) > .001 ? angleTo(origin, enemy) : s.player.facing;
      const impact = { id: enemy.id, enemy: enemy.type, x: enemy.x, y: enemy.y, facing: enemy.facing,
        angle: direction, tier, damage, step: s.player.comboStep, killed: !enemy.hp, cause, combo: ++s.combo };
      enemy.flash = HIT_FLASH;
      if (phaseBreak) {
        s.bossPhase = enemy.phase = 2;
        enemy.attackIndex = 0;
        warn(enemy, 'shift', 1.05);
        emit('boss_shift', impact);
      } else if (!boss || cause === 'resonance') {
        enemy.state = 'stagger';
        enemy.timer = cause === 'resonance' ? .65 : IMPACT[tier].stagger;
        enemy.staggeredAt = s.elapsed;
        enemy.pushSpeed = boss ? 0 : knockback(tier, enemy.type) / enemy.timer;
        enemy.pushAngle = direction;
      }
      s.comboMax = Math.max(s.comboMax, s.combo);
      s.comboTime = 1.6;
      const multiplier = 1 + Math.min(6, Math.floor((s.combo - 1) / 3)) * .25;
      const points = Math.round(10 * damage * multiplier);
      s.score += points; s.points.combo += points;
      emit('hit', { ...impact, points, multiplier });
      if (!enemy.hp) {
        s.kills++;
        const base = ENEMIES[enemy.type].points;
        const bonus = Math.round(base * multiplier);
        s.score += bonus; s.points.kills += base; s.points.combo += bonus - base;
        emit('kill', { ...impact, points: bonus, multiplier });
        if (boss) s.enemies = []; // Surviving escorts retreat with the sovereign's fall.
      }
      if (!strongest || IMPACT[tier].stop > IMPACT[strongest.tier].stop) strongest = impact;
    }
    if (strongest) emit('impact', { ...strongest, stop: feedback.strike(strongest.tier) });
    s.enemies = s.enemies.filter(e => e.hp > 0);
  }

  function slash() {
    const p = s.player;
    p.comboStep = p.chainTime > 0 ? p.comboStep % 3 + 1 : 1;
    const strike = STRIKES[p.comboStep - 1];
    p.chainTime = PLAYER.chainWindow;
    p.slashArc = strike.arc;
    p.slashCd = slashTiming(s);
    p.slashTime = PLAYER.slashTime;
    p.slashAngle = p.facing;
    p.slashSide *= -1;
    const critical = p.focusTime > 0;
    const charged = p.energy >= 45;
    const power = strike.damage * (critical ? 1 + level(s, 'phase_focus') : 1) + Number(charged);
    if (charged) p.energy -= 45;
    p.focusTime = 0;
    emit('slash', { x: p.x, y: p.y, angle: p.facing, side: p.slashSide, radius: p.slashRadius,
      step: p.comboStep, arc: strike.arc, damage: power, critical });
    const targets = s.enemies.filter(e => inSector(p, { x: e.x, y: e.y, radius: ENEMIES[e.type].radius }, p.slashRadius, strike.arc));
    hitGroup(targets, power, p, 'slash', critical || p.comboStep === 3);
    slashBuild(s, strike, emit, hitGroup);
  }

  function damagePlayer(source) {
    const p = s.player;
    if (p.invul > 0 || s.mode !== 'playing') return;
    const cause = source.cause || { stalker: 'stalker_lunge', crusher: 'crusher_slam', pulse_mine: 'pulse_mine', boss: 'boss_attack' }[source.type];
    s.lastDamageSource = cause;
    s.tookDamage = true;
    if (p.shield) p.shield--; else p.hp--;
    p.invul = PLAYER.damageGrace;
    s.combo = 0;
    s.comboTime = 0;
    emit('player_damage', { x: p.x, y: p.y, hp: p.hp, source: cause,
      sourceId: source.id, attackerId: source.attackerId ?? source.id, warnedAt: source.warnedAt });
    if (p.hp === 0) {
      s.deathCause = cause;
      settle('defeat');
    }
  }

  function updatePlayer(dt, input) {
    const p = s.player;
    for (const key of ['slashCd', 'slashTime', 'dashCd', 'invul', 'chainTime']) {
      p[key] = p[key] <= dt + 1e-9 ? 0 : p[key] - dt;
    }
    if (!p.chainTime) p.comboStep = 0;
    const dx = input.moveX || 0, dy = input.moveY || 0;
    const moving = dx !== 0 || dy !== 0;
    const direction = moving ? Math.atan2(dy, dx) : p.facing;
    if (input.aim && rangeTo(p, input.aim) > 0.5) p.facing = angleTo(p, input.aim);
    else if (moving) p.facing = direction;
    if ((input.dash || pending.dash) && !p.dashCd) {
      pending.dash = false;
      p.focusTriggered = false;
      focusOnDodge(s, emit);
      p.dashTime = PLAYER.dashTime;
      p.dashCd = p.dashCooldown;
      p.dashAngle = moving ? direction : p.facing;
      p.invul = Math.max(p.invul, PLAYER.dashGrace);
      emit('dash', { x: p.x, y: p.y });
    }
    const burst = Math.min(dt, p.dashTime);
    if (burst) {
      p.trail.unshift({ x: p.x, y: p.y, angle: p.dashAngle, time: s.elapsed });
      if (p.trail.length > 4) p.trail.pop();
      move(p, p.dashAngle, PLAYER.dashDistance * burst / PLAYER.dashTime);
    }
    p.dashTime = Math.max(0, p.dashTime - burst);
    if (moving) move(p, direction, (dt - burst) * p.speed * (p.focusTime > 0 ? 1.2 : 1));
    confine(p, PLAYER.radius, s.bossPhase ? 112 : WORLD.hud);
    if (burst) {
      focusOnDodge(s, emit);
      if (!p.dashTime) dashExit(s, emit, hitGroup);
    }
    if ((input.slash || input.slashHeld || pending.slash) && !p.slashCd) {
      pending.slash = false;
      slash();
    }
  }

  function recover(e, spec) {
    e.state = 'recover';
    e.timer = spec.recovery;
  }

  function volley(e, angles, speed) {
    for (const spread of angles) {
      s.bullets.push({ id: nextId++, type: 'bullet', x: e.x, y: e.y, facing: e.facing + spread,
        speed, hp: 1, state: 'flying', life: 5, attackerId: e.id, warnedAt: e.warnedAt,
        cause: e.type === 'boss' ? 'boss_attack' : 'orbiter_bullet' });
    }
    emit('volley', { x: e.x, y: e.y, count: angles.length });
  }

  function blast(e, radius) {
    emit(e.type === 'pulse_mine' ? 'mine_pulse' : 'slam', { x: e.x, y: e.y, radius });
    if (rangeTo(e, s.player) <= radius + PLAYER.radius) damagePlayer(e);
  }

  function bossAttack(e) {
    const spec = ENEMIES.boss;
    if (e.attack === 'lunge') {
      e.state = 'charge'; e.timer = spec.chargeTime; return;
    }
    if (e.attack === 'cross') {
      const dx = s.player.x - e.x, dy = s.player.y - e.y;
      const c = Math.cos(e.facing), n = Math.sin(e.facing);
      emit('laser', { x: e.x, y: e.y, angle: e.facing });
      if (Math.min(Math.abs(dx*c + dy*n), Math.abs(dy*c - dx*n)) <= 9 + PLAYER.radius) damagePlayer(e);
    } else if (e.attack === 'shift') {
      blast(e, spec.blastRadius);
      s.enemies.push(spawn('stalker', .25), spawn('pulse_mine', 3.4), spawn('crusher', 4.7));
      emit('guards', { count: 3 });
    } else volley(e, BOSS_FAN, spec.bulletSpeed);
    recover(e, spec);
  }

  function updateEnemy(e, dt) {
    const spec = ENEMIES[e.type], p = s.player;
    const distance = rangeTo(e, p);
    if (e.state === 'stagger') {
      if (e.staggeredAt === s.elapsed) return;
      const part = Math.min(e.timer, dt);
      move(e, e.pushAngle, e.pushSpeed * part);
      confine(e, spec.radius, s.bossPhase ? 100 : WORLD.hud);
      e.timer -= part;
      if (e.timer <= 1e-9) { e.timer = 0; e.state = 'approach'; }
      return;
    }
    const attackTime = Math.min(e.timer, dt);
    e.timer = Math.max(0, e.timer - dt);
    if (e.state === 'charge') {
      move(e, e.facing, spec.chargeSpeed * attackTime);
      confine(e, spec.radius, s.bossPhase ? 100 : WORLD.hud);
      if (rangeTo(e, p) <= spec.radius + PLAYER.radius) damagePlayer(e);
      if (!e.timer) {
        if (e.type === 'boss') blast(e, spec.blastRadius);
        recover(e, spec);
      }
      return;
    }
    if (e.state === 'telegraph') {
      if (e.timer) return;
      if (e.type === 'boss') { bossAttack(e); return; }
      if (e.type === 'stalker') {
        e.state = 'charge';
        e.timer = spec.chargeTime;
      } else {
        if (e.type === 'orbiter') volley(e, volleyAngles(s.wave), spec.bulletSpeed);
        else blast(e, spec.blastRadius);
        recover(e, spec);
      }
      return;
    }
    if (e.state === 'recover' && e.timer) {
      if (e.type === 'orbiter') {
        move(e, angleTo(e, p) + e.orbit * Math.PI / 2, spec.speed * dt * 0.73);
        confine(e, spec.radius, s.bossPhase ? 100 : WORLD.hud);
      }
      return;
    }
    e.state = 'approach';
    e.facing = angleTo(e, p);
    if (distance > spec.reach) {
      move(e, e.facing, spec.speed * dt * (s.endless ? Math.min(1.65, 1 + .042 * (s.wave - 6)) : 1));
      confine(e, spec.radius, s.bossPhase ? 100 : WORLD.hud);
      return;
    }
    if (e.type === 'boss') {
      const sequence = e.phase === 1 ? ['fan', 'lunge'] : ['cross', 'fan', 'lunge'];
      warn(e, sequence[e.attackIndex++ % sequence.length], spec.windup);
    } else warn(e, e.type, spec.windup);
  }

  function step(dt, input = {}, realDt = dt) {
    if (input.toggleFx) reducedEffects = !reducedEffects;
    if (s.mode === 'title' || s.mode === 'victory' || s.mode === 'defeat') {
      if (s.mode === 'victory' && input.endless) {
        s.endless = true; s.rank = null;
        s.player.hp = Math.min(s.player.maxHp, s.player.hp + 2);
        startWave(); return;
      }
      if (input.start) {
        s = initialState();
        feedback = new FeedbackDirector();
        nextId = 1;
        records.start();
        emit('start');
        startWave();
      }
      return;
    }
    if (s.mode === 'upgrade') {
      if (Number.isInteger(input.choice)) choose(input.choice);
      return;
    }
    if (!(dt > 0) || !Number.isFinite(dt)) return;
    if (!(realDt > 0) || !Number.isFinite(realDt)) return;
    s.elapsed += realDt;
    s.player.focusTime = Math.max(0, s.player.focusTime - realDt);
    if (input.dash && feedback.stop > 0 && !s.clearTime && s.player.dashCd <= PLAYER.bufferWindow) {
      if (!pending.dash) s.bufferedInputs++;
      pending.dash = true;
      emit('dash_queued', { x: s.player.x, y: s.player.y });
      feedback.releaseForDash();
    }
    const live = feedback.advance(realDt);
    for (const enemy of s.enemies) enemy.flash = Math.max(0, enemy.flash - realDt);
    if (s.clearTime > 0) {
      s.clearTime = Math.max(0, s.clearTime - realDt);
      s.player.slashTime = Math.max(0, s.player.slashTime - live);
      if (s.clearTime < 1e-9) { s.clearTime = 0; finishWave(); }
      return;
    }
    for (const action of ['slash', 'dash']) {
      const cd = action === 'slash' ? s.player.slashCd : s.player.dashCd;
      if (input[action] && !pending[action] && cd <= PLAYER.bufferWindow + 1e-9 && (cd > 0 || live === 0)) {
        pending[action] = true;
        s.bufferedInputs++;
      }
    }
    dt = Math.min(dt, 0.05) * live / realDt;
    if (dt <= 1e-9) return;
    s.comboTime = Math.max(0, s.comboTime - dt);
    if (!s.comboTime) s.combo = 0;
    for (const pillar of s.pylons) pillar.cd = Math.max(0, pillar.cd - dt);
    updatePlayer(dt, input);
    advanceCrescents(s, dt, hitGroup);
    if (!s.enemies.length) {
      if (s.reserves) { deploy(s.reserves); s.reserves = null; return; }
      s.clearTime = s.bossPhase ? BOSS_CLEAR_TIME : CLEAR_TIME;
      s.crescents = []; s.player.focusTime = 0;
      s.bullets = [];
      return;
    }
    for (const e of s.enemies) {
      updateEnemy(e, dt);
      if (s.mode === 'defeat') return;
    }
    s.bullets = s.bullets.filter(b => {
      move(b, b.facing, dt * b.speed);
      b.life -= dt;
      if (rangeTo(b, s.player) <= PLAYER.radius + 4) {
        damagePlayer(b);
        return false;
      }
      return b.life > 0 && b.x >= 0 && b.y >= WORLD.hud && b.x <= WORLD.width && b.y <= WORLD.height;
    });
  }

  return Object.freeze({ step, getState: () => ({ ...structuredClone(s), records: records.read(), reducedEffects, feedback: feedback.view(reducedEffects) }) });
}
