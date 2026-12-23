import { WORLD, UPGRADES, WAVES } from './constants.js';
import { createEngine } from './engine.js';
import { createRecords } from './storage.js';
import { createAudio } from './audio.js';
import { createRenderer } from './renderer.js';
import { installTelemetry } from './telemetry.js';

const byId = id => document.getElementById(id);
const canvas = byId('arena'), stage = byId('stage'), sound = byId('sound');
const choiceButtons = Array.from(document.querySelectorAll('[data-choice]'));
const audio = createAudio();
let telemetry, earlyErrors = 0;
function recordError() {
  if (telemetry) telemetry.recordError();
  else earlyErrors++;
}
window.addEventListener('error', recordError);
window.addEventListener('unhandledrejection', recordError);

const renderer = createRenderer(canvas);
const engine = createEngine({ records: createRecords(() => window.localStorage), reducedEffects: window.matchMedia('(prefers-reduced-motion: reduce)').matches, onEvent(e) {
  telemetry.recordEvent(e);
  renderer.onEvent(e);
  audio.play(e);
} });
telemetry = installTelemetry(window, engine.getState, audio.hasAudio);
for (let i = 0; i < earlyErrors; i++) telemetry.recordError();

let mode = null, aim = null, mouseSlash = false;
const held = new Set();
let pressed = {};
const bound = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Space', 'KeyJ', 'ShiftLeft', 'ShiftRight', 'KeyK', 'KeyM', 'KeyV', 'Enter', 'KeyR', 'KeyE', 'Digit3', 'Numpad3', 'Digit1', 'Digit2', 'Numpad1', 'Numpad2']);

function clearInput() { held.clear(); pressed = {}; aim = null; mouseSlash = false; }
function toggleMute() {
  const muted = audio.toggleMute();
  sound.setAttribute('aria-pressed', String(muted));
  byId('sound-label').textContent = muted ? '静音 / MUTED' : '音效 / AUDIO';
}
function command(key, value = true) { audio.unlock(); pressed[key] = value; }
byId('start').addEventListener('click', () => command('start'));
byId('retry').addEventListener('click', () => command('start'));
byId('endless').addEventListener('click', () => command('endless'));
for (const button of choiceButtons) button.addEventListener('click', () => command('choice', Number(button.dataset.choice)));
sound.addEventListener('click', () => {
  audio.unlock();
  toggleMute();
  if (mode === 'playing') canvas.focus({ preventScroll: true });
});

byId('effects').addEventListener('click', () => {
  pressed.toggleFx = true;
  if (mode === 'playing') canvas.focus({ preventScroll: true });
});

window.addEventListener('keydown', e => {
  if (!bound.has(e.code) || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.target.closest?.('button') && ['Space', 'Enter'].includes(e.code)) return;
  e.preventDefault();
  if (e.repeat) return;
  audio.unlock();
  held.add(e.code);
  if (e.code === 'KeyE') pressed.endless = true;
  if (['Digit3', 'Numpad3'].includes(e.code)) pressed.choice = 2;
  if (e.code === 'KeyV') pressed.toggleFx = true;
  if (e.code === 'KeyM') toggleMute();
  if (['Enter', 'KeyR'].includes(e.code)) pressed.start = true;
  if (['Space', 'KeyJ'].includes(e.code)) pressed.slash = true;
  if (['ShiftLeft', 'ShiftRight', 'KeyK'].includes(e.code)) pressed.dash = true;
  if (['Digit1', 'Numpad1'].includes(e.code)) pressed.choice = 0;
  if (['Digit2', 'Numpad2'].includes(e.code)) pressed.choice = 1;
});
window.addEventListener('keyup', e => held.delete(e.code));
function pointerAim(e) {
  const box = canvas.getBoundingClientRect();
  aim = { x: (e.clientX - box.left) * WORLD.width / box.width, y: (e.clientY - box.top) * WORLD.height / box.height };
}
canvas.addEventListener('pointermove', e => { if (mode === 'playing') pointerAim(e); });
canvas.addEventListener('pointerleave', () => { aim = null; });
canvas.addEventListener('pointerdown', e => {
  if (mode !== 'playing') return;
  e.preventDefault(); audio.unlock(); canvas.focus({ preventScroll: true }); pointerAim(e);
  if (e.button === 0) { mouseSlash = true; pressed.slash = true; }
  if (e.button === 2) pressed.dash = true;
});
window.addEventListener('pointerup', e => { if (e.button === 0) mouseSlash = false; });
window.addEventListener('pointercancel', clearInput);
window.addEventListener('blur', clearInput);
canvas.addEventListener('contextmenu', e => e.preventDefault());

function active(a, b) { return held.has(a) || held.has(b); }
function nextInput() {
  const input = { ...pressed, aim,
    moveX: Number(active('KeyD', 'ArrowRight')) - Number(active('KeyA', 'ArrowLeft')),
    moveY: Number(active('KeyS', 'ArrowDown')) - Number(active('KeyW', 'ArrowUp')),
    slashHeld: mouseSlash || active('Space', 'KeyJ'),
  };
  pressed = {};
  return input;
}

function updateMenu(s) {
  if (stage.dataset.reduced !== String(s.reducedEffects)) {
    stage.dataset.reduced = String(s.reducedEffects);
    byId('effects').setAttribute('aria-pressed', String(s.reducedEffects));
    byId('effects-label').textContent = s.reducedEffects ? '柔光减震 / REDUCED FX' : '特效标准 / FX';
  }
  if (s.mode === mode) return;
  mode = s.mode;
  stage.dataset.mode = mode;
  clearInput();
  byId('menu').hidden = mode === 'playing';
  byId('controls').hidden = mode === 'playing';
  byId('start').hidden = mode !== 'title';
  byId('endless').hidden = mode !== 'victory';
  const record = byId('record'), history = s.records;
  record.hidden = mode === 'playing' || mode === 'upgrade' || !history.best_rank;
  byId('rank-badge').textContent = history.best_rank || '—';
  byId('record-label').textContent = '最佳 / BEST  ' + history.best_score +
    '  ·  连击 / Chain ' + history.best_combo + '  ·  通关 / Clears ' + history.clears_count + '/' + history.runs_count;
  if (mode === 'title') return;
  byId('retry').hidden = !['victory', 'defeat'].includes(mode);
  byId('choices').hidden = mode !== 'upgrade';
  if (mode === 'playing') {
    canvas.focus({ preventScroll: true });
    byId('announcement').textContent = '第 ' + s.wave + ' 波 / Wave ' + s.wave;
    return;
  }
  const upgrade = mode === 'upgrade', won = mode === 'victory';
  byId('heading').firstElementChild.textContent = upgrade ? 'WAVE' : won ? 'SECTOR' : 'SIGNAL';
  byId('heading').lastElementChild.textContent = upgrade ? 'CLEAR' : won ? 'CLEAR' : 'LOST';
  byId('eyebrow').textContent = upgrade ? '波次完成 / WAVE CLEAR' : '战斗结算 / RESULTS';
  byId('subtitle').textContent = upgrade ? '三选一 / CHOOSE ONE' : (won ? '战役通关' : '战斗失败') + ' · 评级 / RANK ' + s.rank;
  byId('detail').textContent = '波次 / Wave ' + s.wave + (s.endless ? ' / ∞' : ' / ' + WAVES.length) + '　·　击破 / Kills ' + s.kills + '　·　得分 / Score ' + s.score;
  if (!upgrade) {
    byId('detail').textContent += '\n击杀 / Kills ' + s.points.kills + '  +  连击 / Chain ' + s.points.combo +
      '  +  无伤 / Flawless ' + s.points.flawless;
    if (s.deathCause) {
      const causes = { orbiter_bullet: '狙击弹 / Sniper', stalker_lunge: '冲锋 / Lunge', crusher_slam: '重锤 / Slam',
        pulse_mine: '雷哨脉冲 / Mine', boss_attack: '首领攻击 / Sovereign' };
      byId('detail').textContent += '\n致命一击 / Final hit　' + causes[s.deathCause];
    }
  }
  byId('loadout').hidden = !upgrade;
  if (upgrade) {
    const installed = [...new Set(s.upgrades)].map(id => UPGRADES[id].name + (s.upgrades.filter(key => key === id).length > 1 ? ' ×' + s.upgrades.filter(key => key === id).length : '')).join(' · ') || '尚无 / None';
    byId('loadout').textContent = 'HP ' + s.player.hp + '/' + s.player.maxHp + '　·　强化 / Build　' + installed;
    choiceButtons.forEach((button, i) => {
      const info = UPGRADES[s.choices[i]], span = button.querySelector('span');
      const small = document.createElement('small'); small.textContent = info.detail;
      span.replaceChildren(info.name, small);
    });
  }
  byId('announcement').textContent = byId('subtitle').textContent + '。' + byId('detail').textContent;
}

const fixedDt = 1 / 60;
let previous = null, accumulator = 0;
document.addEventListener('visibilitychange', () => { clearInput(); previous = null; accumulator = 0; });
function frame(now) {
  if (!document.hidden) {
    const ms = previous === null ? 0 : now - previous;
    previous = now;
    telemetry.recordFrame(ms);
    const dt = Math.min(0.05, Math.max(0, ms / 1000));
    accumulator += dt;
    while (accumulator + 1e-9 >= fixedDt) {
      engine.step(fixedDt, nextInput(), fixedDt * (dt > 0 ? ms / 1000 / dt : 1));
      accumulator -= fixedDt;
    }
    const state = engine.getState();
    updateMenu(state);
    renderer.draw(state, now / 1000, dt);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
