import { COLORS as C, WORLD, PLAYER, ENEMIES, WAVES, CLEAR_TIME, BOSS_CLEAR_TIME, BOSS_FAN, volleyAngles } from './constants.js';

import { IMPACT, HIT_FLASH } from './feedback.js';

const TAU = Math.PI * 2;
const stars = Array.from({ length: 136 }, (_, i) => ({
  x: ((i * 479 + i * i * 13) % 959) + 0.5, y: ((i * 313 + i * i * 17) % 539) + 0.5,
  radius: i % 9 === 0 ? 1.35 : 0.7,
}));

function polygon(g, points, fill, stroke) {
  g.beginPath(); g.moveTo(...points[0]);
  for (const p of points.slice(1)) g.lineTo(...p);
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.stroke(); }
}
function line(g, x, y, xx, yy, color, width = 1) {
  g.beginPath(); g.moveTo(x, y); g.lineTo(xx, yy); g.strokeStyle = color; g.lineWidth = width; g.stroke();
}
function circle(g, x, y, radius, color, fill = false) {
  g.beginPath(); g.arc(x, y, radius, 0, TAU);
  if (fill) { g.fillStyle = color; g.fill(); } else { g.strokeStyle = color; g.stroke(); }
}
function label(g, text, x, y, color, size = 11, bold = false) {
  g.font = (bold ? 'bold ' : '') + size + 'px Consolas, "Microsoft YaHei", monospace';
  g.fillStyle = color; g.fillText(text, x, y);
}
function glow(g, x, y, radius, color) {
  const grad = g.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, color); grad.addColorStop(1, 'transparent');
  g.fillStyle = grad; g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawSpace(g) {
  g.fillStyle = C.space; g.fillRect(0, 0, WORLD.width, WORLD.height);
  glow(g, 710, 192, 420, '#1743497a');
  glow(g, 202, 512, 380, '#17314e6a');
  for (let x = 24; x < 960; x += 44) line(g, x, 0, x, 540, '#28495342', 0.6);
  for (let y = 23; y < 540; y += 44) line(g, 0, y, 960, y, '#28495342', 0.6);
  for (const [i, s] of stars.entries()) {
    circle(g, s.x, s.y, s.radius, i % 5 === 0 ? '#94cbc9' : '#526e81', true);
    if (i % 23 === 0) {
      line(g, s.x - 3, s.y, s.x + 3, s.y, '#96c6c77a');
      line(g, s.x, s.y - 3, s.x, s.y + 3, '#96c6c77a');
    }
  }
}

// Faceted hull, swept wings and a gold spine share one silhouette at both scales.
function ship(g, x, y, angle, scale) {
  g.save(); g.translate(x, y); g.rotate(angle); g.scale(scale, scale);
  g.lineWidth = 0.25;
  polygon(g, [[-8,-4],[-29,-2],[-13,0],[-33,2],[-8,4]], '#49ebcd80');
  polygon(g, [[28,0],[-19,-13],[-10,-3],[-15,0],[-10,3],[-19,13]], '#126f77', '#a6fff1');
  polygon(g, [[28,0],[-19,-13],[-7,-5]], '#9bffed');
  polygon(g, [[-19,-13],[-9,-11],[-3,-6],[-7,-5]], '#c7fff1');
  polygon(g, [[28,0],[-7,-5],[-11,-1]], '#26a69e');
  polygon(g, [[28,0],[-19,13],[-6,5]], '#37c2ad');
  polygon(g, [[-19,13],[-10,3],[-6,5]], '#14657a');
  polygon(g, [[24,0],[-5,-2.4],[-13,0],[-5,2.4]], C.gold);
  polygon(g, [[16,0],[-5,-1.1],[-8,0],[-5,1.1]], '#ffe6aa');
  polygon(g, [[-11,-4],[-16,-6],[-14,-2]], '#caf5e8');
  polygon(g, [[-11,4],[-16,6],[-14,2]], '#8becdb');
  g.restore();
}

function coverArt(g, t, mode) {
  const x = 699, y = 259;
  const defeat = mode === 'defeat';
  const accent = defeat ? '#ff9879' : '#90fbe1';
  glow(g, x, y, 217, defeat ? '#7d424333' : '#14665c5c');
  g.save(); g.translate(x, y);
  g.lineWidth = 1;
  for (const radius of [123, 165, 180]) {
    g.setLineDash(radius === 165 ? [2, 6] : []);
    circle(g, 0, 0, radius, '#518a8d53');
  }
  g.setLineDash([]);
  for (let i = 0; i < 100; i++) {
    const a = i * TAU / 100, major = i % 5 === 0;
    const r = major ? 172 : 177;
    line(g, r * Math.cos(a), r * Math.sin(a), 180 * Math.cos(a), 180 * Math.sin(a), major ? '#759a9cb0' : '#36565f');
  }
  g.rotate(-0.63 + Math.sin(t * 0.36) * 0.025);
  // Speed streaks terminate behind the hull.
  for (let i = 0; i < 23; i++) {
    const yy = ((i * 31) % 137) - 68;
    const xx = -91 - i * 13 % 74;
    line(g, xx - (21 + i % 6 * 9), yy, xx + 8, yy - 1, i % 5 ? '#378b864a' : '#77ddbfaa', i % 4 ? 1 : 2);
  }
  const slash = g.createLinearGradient(-135, 70, 116, -98);
  slash.addColorStop(0, '#1b7f7708'); slash.addColorStop(0.44, '#28bca9a8');
  slash.addColorStop(0.8, accent); slash.addColorStop(1, '#ffe6a0');
  g.beginPath(); g.moveTo(-172, 72);
  g.bezierCurveTo(-14, 85, 145, 25, 153, -89);
  g.bezierCurveTo(176, 34, 50, 122, -172, 72);
  g.fillStyle = slash; g.fill();
  g.beginPath(); g.moveTo(-150, 79); g.bezierCurveTo(20, 115, 163, 28, 153, -80);
  g.strokeStyle = '#b9ffee'; g.lineWidth = 1.7; g.stroke();
  for (let i = 0; i < 8; i++) {
    const xx = -84 + i * 27, yy = 96 - i * i * 1.7;
    polygon(g, [[xx, yy], [xx + 11, yy - 4], [xx + 2, yy + 2]], i % 3 ? '#65d6c2' : C.gold);
  }
  ship(g, 1, -2 + Math.sin(t * 0.9) * 1.8, 0, 3.65);
  g.restore();
  for (const [xx, yy, r] of [[845, 139, 5], [549, 364, 3], [811, 386, 3]]) {
    polygon(g, [[xx-r,yy],[xx,yy-r*1.5],[xx+r,yy],[xx,yy+r*1.5]], C.gold);
  }
}

// A small seamless gas texture provides broad movement without per-frame noise generation.
function makeNebula() {
  const tile = document.createElement('canvas');
  tile.width = 384; tile.height = 192;
  const ctx = tile.getContext('2d');
  const image = ctx.createImageData(tile.width, tile.height);
  for (let y = 0; y < tile.height; y++) for (let x = 0; x < tile.width; x++) {
    const u = x / tile.width * TAU, v = y / tile.height * TAU;
    const fold = Math.sin(u + 2 * v + 1.4 * Math.sin(2 * u - v));
    const mist = (1 + Math.sin(2 * u + v + 2 * fold)) * 0.5;
    const vein = Math.pow((1 + Math.cos(3 * v - u + 2 * fold)) * 0.5, 5);
    const i = (y * tile.width + x) * 4;
    image.data[i] = 6 + mist * 13 + vein * 4;
    image.data[i + 1] = 17 + mist * 20 + vein * 16;
    image.data[i + 2] = 29 + mist * 22 + vein * 12;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return tile;
}

const atmospheres = ['#42bbaf', '#55b4cf', '#9496c9', '#b69a83', '#d78a92'];
function arena(g, nebula, s, t) {
  const p = s.player, accent = atmospheres[(s.wave - 1) % atmospheres.length];
  const driftX = (t * 18 + p.x * 0.05) % 768, driftY = (t * 6 + p.y * 0.03) % 384;
  for (let y = -driftY; y < 552; y += 384)
    for (let x = -driftX; x < 972; x += 768) g.drawImage(nebula, x, y, 769, 385);
  for (let layer = 0; layer < 3; layer++) {
    const rate = layer + 1;
    g.fillStyle = ['#677b92', '#87a6ad', '#afcec5'][layer];
    for (let i = layer; i < stars.length; i += 3) {
      const star = stars[i];
      const x = (star.x + 9600 - t * rate * 8 % 960 - p.x * rate * 0.035) % 960;
      const y = (star.y + 5400 + t * rate * 2 % 540 - p.y * rate * 0.02) % 540;
      g.fillRect(x, y, star.radius + rate * 0.3, star.radius);
    }
  }
  g.strokeStyle = accent + '38'; g.lineWidth = 0.85;
  g.beginPath();
  for (let x = 16; x < 970; x += 46) { g.moveTo(x, 60); g.lineTo(x, 536); }
  for (let y = 66; y < 550; y += 42) {
    g.moveTo(0, y);
    for (let x = 0; x <= 984; x += 24) g.lineTo(x, y + 3 * Math.sin(x * 0.012 + y * 0.014 - t * 1.5));
  }
  g.stroke();
  g.strokeStyle = accent + '64'; g.lineWidth = 1.5; g.strokeRect(14, 64, 932, 462);
  g.setLineDash([27, 121]); g.lineDashOffset = -t * 51;
  g.strokeStyle = accent; g.strokeRect(14, 64, 932, 462); g.setLineDash([]); g.lineDashOffset = 0;
}

function drawPylon(g, p, t) {
  const ready = p.cd <= 0, color = ready ? C.teal : '#7895ad';
  g.save(); g.translate(p.x, p.y);
  circle(g, 0, 0, 23, ready ? '#28565e' : '#263e51');
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3 - Math.PI / 2;
    g.beginPath(); g.arc(0, 0, 23, a, a + 1.72); g.lineWidth = 2.4;
    g.strokeStyle = i < p.charge ? C.gold : '#42606e'; g.stroke();
  }
  const bob = Math.sin(t * 2 + p.x) * 1.6;
  g.translate(0, bob);
  polygon(g, [[0,-20],[12,-2],[0,16],[-12,-2]], '#123c50', color);
  polygon(g, [[0,-18],[3,-2],[0,12],[-7,0]], ready ? '#80dcce' : '#5f8395');
  polygon(g, [[0,-15],[8,-2],[3,-2]], C.gold);
  g.textAlign = 'center'; label(g, ready ? p.charge + ' / 3' : Math.ceil(p.cd) + 's', 0, 34, color, 10, true);
  g.restore();
}

function drawWarning(g, e, wave) {
  const spec = ENEMIES[e.type];
  const progress = 1 - e.timer / (e.windup || spec.windup);
  const color = C[e.type];
  g.save(); g.translate(e.x, e.y); g.rotate(e.facing);
  if (e.attack === 'cross') {
    for (let i = 0; i < 2; i++) {
      g.fillStyle = '#ff658837'; g.fillRect(-1050, -9, 2100, 18);
      line(g, -1050, -9, 1050, -9, '#ff9aac', 1.3); line(g, -1050, 9, 1050, 9, '#ff9aac', 1.3);
      g.rotate(Math.PI/2);
    }
  } else if (e.type === 'crusher' || e.type === 'pulse_mine' || e.attack === 'shift') {
    circle(g, 0, 0, spec.blastRadius, color + '19', true);
    circle(g, 0, 0, spec.blastRadius, color);
    circle(g, 0, 0, spec.blastRadius * progress, color + 'b3');
    g.setLineDash([4, 6]); circle(g, 0, 0, spec.blastRadius - 5, '#ffd19f'); g.setLineDash([]);
  } else if (e.type === 'stalker' || e.attack === 'lunge') {
    const length = spec.chargeTime * spec.chargeSpeed;
    if (e.type === 'boss') {
      const toX = Math.max(52, Math.min(908, e.x + Math.cos(e.facing) * length));
      const toY = Math.max(132, Math.min(488, e.y + Math.sin(e.facing) * length));
      g.save(); g.rotate(-e.facing); circle(g, toX-e.x, toY-e.y, spec.blastRadius, color + '17', true);
      circle(g, toX-e.x, toY-e.y, spec.blastRadius, color + 'bb'); g.restore();
    }
    const corridor = g.createLinearGradient(0, 0, length, 0);
    corridor.addColorStop(0, color + '16'); corridor.addColorStop(1, color + '66');
    polygon(g, [[0,-13],[length,-13],[length+8,0],[length,13],[0,13]], corridor, color + 'bb');
    line(g, 8, 0, length * progress, 0, color, 2);
  } else {
    const lock = Math.hypot(e.targetX - e.x, e.targetY - e.y);
    circle(g, lock, 0, 7 + (1 - progress) * 8, color);
    line(g, lock - 11, 0, lock + 11, 0, color); line(g, lock, -11, lock, 11, color);
    for (const angle of (e.type === 'boss' ? BOSS_FAN : volleyAngles(wave))) {
      g.save(); g.rotate(angle); g.setLineDash([5, 7]);
      line(g, 17, 0, 375, 0, color + 'a6'); g.restore();
    }
  }
  g.beginPath(); g.arc(0, 0, spec.radius + 6, -Math.PI / 2, -Math.PI / 2 + progress * TAU);
  g.lineWidth = 2.5; g.strokeStyle = '#ffe7ae'; g.stroke(); g.restore();
}

function enemy(g, e, t, reduced) {
  const spec = ENEMIES[e.type], lit = e.flash > 0 && !reduced;
  const color = lit ? '#adfbea' : C[e.type];
  const metal = lit ? '#b9f7e7' : '#713d46';
  g.save(); g.translate(e.x, e.y); g.rotate(e.facing); g.lineWidth = 1.6;
  if (e.type === 'boss') {
    const edge = e.phase === 2 ? '#ff98b2' : color;
    for (let i = 0; i < 4; i++) {
      polygon(g, [[10,-9],[36,-14],[26,-2],[46,0],[19,9]], lit ? '#d8edc7' : '#674955', edge);
      polygon(g, [[33,-12],[25,0],[16,2]], edge); g.rotate(Math.PI/2);
    }
    polygon(g, [[0,-21],[22,0],[0,21],[-22,0]], '#272f51', edge);
    circle(g, 0, 0, 11 + Math.sin(t * 4), edge);
    polygon(g, [[0,-9],[7,0],[0,9],[-7,0]], edge);
  } else if (e.type === 'pulse_mine') {
    for (let i = 0; i < 6; i++) {
      polygon(g, [[7,-4],[19,-3],[14,3],[8,4]], lit ? '#c1f7de' : '#703b68', color);
      g.rotate(Math.PI/3);
    }
    circle(g, 0, 0, 10, '#37243c', true); circle(g, 0, 0, 9, color);
    polygon(g, [[0,-7],[6,0],[0,7],[-6,0]], color);
  } else if (e.type === 'stalker') {
    polygon(g, [[18,0],[-12,-11],[-6,0],[-12,11]], metal, color);
    polygon(g, [[16,-1],[-12,-11],[-3,-4]], lit ? '#bcfae6' : '#ffac83');
    polygon(g, [[12,0],[-7,-5],[-2,0],[-7,5]], color);
  } else if (e.type === 'orbiter') {
    circle(g, 0, 0, 14, lit ? '#baf7de' : '#604134', true); circle(g, 0, 0, 14, color);
    for (let i = 0; i < 3; i++) {
      polygon(g, [[11,-3],[21,0],[11,3]], color); g.rotate(TAU / 3);
    }
    g.beginPath(); g.arc(0, 0, 11, t * 1.5, t * 1.5 + 2.7); g.strokeStyle = '#ffdc9b'; g.stroke();
    circle(g, 0, 0, 6, color); circle(g, 0, 0, 2, '#ffecb5', true);
  } else {
    polygon(g, [[20,-10],[20,10],[10,19],[-12,19],[-20,10],[-20,-10],[-12,-19],[10,-19]], lit ? '#b9f7e7' : '#623045', color);
    polygon(g, [[-17,-9],[-10,-16],[9,-16],[3,-10]], lit ? '#bcfae6' : '#ff9eaa');
    polygon(g, [[13,-9],[13,9],[6,12],[6,-12]], color);
    polygon(g, [[1,0],[-6,-8],[-13,0],[-6,8]], color);
  }
  circle(g, 0, 0, 2.5 + 1.2 * Math.sin(t * 5 + e.id), lit ? '#bcfae6' : '#ffdcaf', true);
  g.restore();
  if (e.hp < e.maxHp && e.hp > 0) {
    line(g, e.x - 13, e.y - spec.radius - 8, e.x + 13, e.y - spec.radius - 8, '#37323c', 3);
    line(g, e.x - 13, e.y - spec.radius - 8, e.x - 13 + 26 * e.hp / e.maxHp, e.y - spec.radius - 8, color, 3);
  }
}

function drawPlayer(g, p, elapsed, reduced) {
  for (let i = p.trail.length - 1; i >= 0; i--) {
    const trail = p.trail[i], age = elapsed - trail.time;
    if (age > 0.17) continue;
    g.save(); g.globalAlpha = (reduced ? .1 : .5) * (1 - age / 0.17);
    ship(g, trail.x, trail.y, trail.angle, 0.87 - i * 0.06);
    g.translate(trail.x, trail.y); g.rotate(trail.angle);
    g.beginPath(); g.ellipse(-8, 0, 4 + age * 21, 9 + age * 60, 0, 0, TAU);
    g.strokeStyle = C.teal; g.stroke(); g.restore();
  }
  if (p.shield > 0) circle(g, p.x, p.y, 24, '#d3b878');
  if (p.focusTime > 0) circle(g, p.x, p.y, 27, C.gold);
  if (p.invul > 0) circle(g, p.x, p.y, 20, p.dashTime ? C.teal : '#ffd6b6');
  ship(g, p.x, p.y, p.facing, 0.91);
  if (!p.slashTime) return;
  const life = p.slashTime / PLAYER.slashTime;
  const radius = p.slashRadius;
  g.save(); g.translate(p.x, p.y); g.rotate(p.slashAngle); g.scale(1, p.slashSide);
  g.globalAlpha = Math.min(1, life * 2) * (reduced ? .2 : 1);
  const a = p.slashArc / 2, heavy = p.comboStep === 3;
  const glowBand = g.createRadialGradient(0, 0, radius * 0.35, 0, 0, radius + 5);
  glowBand.addColorStop(0, '#53cbb600'); glowBand.addColorStop(0.78, '#62f3ce38');
  glowBand.addColorStop(1, heavy ? '#ffcd7777' : '#90ffdf77');
  g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, radius + 4, -a, a); g.closePath();
  g.fillStyle = glowBand; g.fill();
  const blade = g.createLinearGradient(0, -radius, 0, radius);
  blade.addColorStop(0, '#52b99918'); blade.addColorStop(.48, '#75eed5'); blade.addColorStop(1, heavy ? '#ffe7a9' : '#c4f8e4');
  g.beginPath(); g.arc(0, 0, radius, -a, a);
  g.quadraticCurveTo(radius * 1.2 - (heavy ? 24 : 10), -radius * .24, Math.cos(a) * radius, -Math.sin(a) * radius);
  g.fillStyle = blade; g.fill();
  g.beginPath(); g.arc(0, 0, radius + 1, -a, a);
  g.strokeStyle = heavy ? '#ffcd77' : '#c4f8e6'; g.lineWidth = heavy ? 3 : 1.7; g.stroke();
  if (heavy) { g.beginPath(); g.arc(0, 0, radius - 9, -a * .89, a); g.strokeStyle = C.teal; g.lineWidth = 2; g.stroke(); }
  g.restore();
}

function hud(g, s) {
  const p = s.player;
  g.fillStyle = '#07131e'; g.fillRect(0, 0, 960, 56);
  line(g, 0, 55.5, 960, 55.5, '#39535d');
  label(g, 'HULL / 生命', 26, 20, '#a3b8bc');
  for (let i = 0; i < p.maxHp; i++) {
    const x = 26 + i * 22;
    polygon(g, [[x+4,28],[x+20,28],[x+16,39],[x,39]], i < p.hp ? C.teal : '#263943');
  }
  label(g, 'WAVE / 波次', 182, 20, '#a3b8bc');
  label(g, String(s.wave).padStart(2, '0') + (s.endless ? ' / ∞' : ' / 0' + WAVES.length), 182, 42, '#d6f3e9', 18, true);
  label(g, 'SCORE / 分数', 331, 20, '#a3b8bc');
  label(g, String(s.score).padStart(6, '0'), 331, 42, '#d6f3e9', 18, true);
  if (p.shield) label(g, '+' + p.shield, 139, 39, C.gold, 12, true);
  if (p.energy) label(g, 'ϟ' + p.energy, 532, 40, C.teal, 13);
  label(g, 'CHAIN / 连击', 471, 20, '#a3b8bc');
  label(g, '×' + s.combo, 471, 42, C.gold, 18, true);
  label(g, 'DASH / 冲刺', 585, 20, '#a3b8bc');
  line(g, 585, 35, 663, 35, '#293a43', 5);
  line(g, 585, 35, 585 + 78 * (1 - p.dashCd / p.dashCooldown), 35, C.teal, 5);
}

export function createRenderer(canvas) {
  const g = canvas.getContext('2d', { alpha: false });
  const backdrop = document.createElement('canvas');
  backdrop.width = WORLD.width; backdrop.height = WORLD.height;
  drawSpace(backdrop.getContext('2d', { alpha: false }));
  let pixelRatio = 0;
  function resize() {
    const rect = canvas.getBoundingClientRect();
    pixelRatio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(rect.width * pixelRatio));
    const height = Math.max(1, Math.round(rect.height * pixelRatio));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    g.setTransform(canvas.width / WORLD.width, 0, 0, canvas.height / WORLD.height, 0, 0);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  const nebula = makeNebula();
  const effects = [], pool = [];
  let waveBanner = 0, menuAge = 0;
  function add(kind, x, y, life, data) {
    if (effects.length >= 224) return;
    const fx = pool.pop() || {};
    Object.assign(fx, data, { kind, x, y, life, age: 0 });
    effects.push(fx);
  }
  function sparks(e, count, color) {
    for (let i = 0; i < count; i++) {
      const spread = ((i * .618034) % 1 - .5) * (e.killed ? 4.8 : 2);
      const angle = e.angle + spread, speed = 42 + i * 47 % 160;
      add('spark', e.x, e.y, .17 + i % 5 * .055, { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color });
    }
  }
  function burst(e, radius, facets) {
    add('shockfront', e.x, e.y, .29, { radius, angle: e.angle || 0, color: '#1de7b6' });
    add('ring', e.x, e.y, .30, { radius, color: '#ffad36' });
    add('ring', e.x, e.y, .41, { radius: radius * .74, color: C.teal });
    add('star', e.x, e.y, .12, { radius: radius * .30, color: C.gold });
    for (let i = 0; i < facets; i++) {
      const angle = (e.angle || 0) + i * TAU / facets;
      const speed = 85 + i * 47 % 155;
      add('diamond', e.x, e.y, .24 + i % 3 * .065, { angle, vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed,
        color: i % 3 ? '#ffac37' : '#1de7b6' });
    }
  }
  function onEvent(e) {
    if (e.type === 'wave_start') {
      pool.push(...effects); effects.length = 0; waveBanner = 1.05; menuAge = 0;
    } else if (e.type === 'impact' && e.tier !== 'light') {
      const size = e.tier === 'finisher' ? 142 : e.tier === 'kill' ? 108 : 86;
      burst(e, size, e.tier === 'finisher' ? 20 : e.tier === 'kill' ? 16 : 12);
    } else if (e.type === 'resonance') {
      burst(e, e.radius, 20);
    } else if (e.type === 'laser') {
      add('laser', e.x, e.y, .16, { angle: e.angle, color: '#ffada8' });
    } else if (e.type === 'arc') {
      for (const target of e.targets) add('bolt', e.x, e.y, .14, { tx: target.x, ty: target.y, color: C.gold });
    } else if (['echo','parry','focus','pylon_charge','dash_queued'].includes(e.type)) {
      add('ring', e.x, e.y, .19, { radius: e.radius || 25, color: C.teal });
    } else if (e.type === 'hit') {
      const color = e.tier === 'light' ? C.teal : C.gold;
      add('number', e.x + (e.id % 3 - 1) * 8, e.y - 14, .46, { damage: e.damage, combo: e.combo, color });
      if (e.killed) add('shell', e.x, e.y, HIT_FLASH, { enemy: e.enemy, angle: e.facing, id: e.id });
      if (e.tier === 'finisher') {
        add('ring', e.x, e.y, CLEAR_TIME, { radius: 132, color: C.gold });
        add('ring', e.x, e.y, .35, { radius: 79, color: C.teal });
      }
      sparks(e, IMPACT[e.tier].sparks, color);
    } else if (e.type === 'slash') {
      for (let i = 0; i < (e.step === 3 ? 9 : 4); i++) {
        const angle = e.angle + e.side * (i / 9 - .5) * e.arc, r = e.radius - i % 4 * 2;
        add('spark', e.x + Math.cos(angle) * r, e.y + Math.sin(angle) * r, .12 + i * .01, {
          vx: -Math.sin(angle) * e.side * 104, vy: Math.cos(angle) * e.side * 104, color: e.step === 3 ? C.gold : C.teal });
      }
    } else if (['slam','mine_pulse','player_damage'].includes(e.type)) {
      add('ring', e.x, e.y, e.type === 'slam' ? .26 : .19, { radius: e.radius || 37, color: C.crusher });
    }
  }

  // The shock fronts sit behind telegraphs and silhouettes so charged attacks stay readable.
  function drawShockfronts(reduced) {
    for (const f of effects) {
      if (f.kind !== 'shockfront') continue;
      const u = Math.min(1, f.age / f.life);
      const r = f.radius * (.50 + .50 * (1 - (1-u)**2));
      g.save(); g.translate(f.x,f.y); g.rotate(f.angle + .24*u);
      g.globalAlpha = (reduced ? .18 : .90) * Math.pow(1-u, .57);
      for (let i=0; i<4; i++) {
        g.beginPath(); g.arc(0,0,r,.035,1.5);
        g.strokeStyle = i%2 ? '#ff9a29' : f.color; g.lineWidth = f.radius*(.19-.09*u); g.stroke();
        g.beginPath(); g.arc(0,0,r*.64,.24,1.29);
        g.strokeStyle = i%2 ? f.color : '#ffc746'; g.lineWidth = f.radius*.083*(1-u); g.stroke();
        g.rotate(Math.PI/2);
      }
      g.restore();
    }
  }
  function drawForegroundEffect(f, s, t) {
    if (f.kind === 'shockfront') return;
    const u = Math.min(1, f.age / f.life);
    g.save(); g.globalAlpha = Math.min(1, (1 - u) * 3);
    if (s.reducedEffects && f.kind !== 'number') g.globalAlpha *= .2;
    if (f.kind === 'diamond' || f.kind === 'star') {
      const scale = 1-u;
      g.translate(f.x + (f.kind === 'diamond' ? f.vx*f.age : 0), f.y + (f.kind === 'diamond' ? f.vy*f.age : 0));
      g.rotate(f.kind === 'diamond' ? f.angle : u * .6);
      const r = (f.kind === 'diamond' ? 10 : f.radius) * scale;
      polygon(g, [[r,0],[0,r*.29],[-r,0],[0,-r*.29]], f.color);
      if (f.kind === 'star') { g.rotate(Math.PI/2); polygon(g, [[r,0],[0,r*.22],[-r,0],[0,-r*.22]], C.ice); }
    } else if (f.kind === 'laser') {
      g.translate(f.x, f.y); g.rotate(f.angle);
      for (let k=0; k<2; k++) { line(g,-1100,0,1100,0,f.color,7*(1-u)); g.rotate(Math.PI/2); }
    } else if (f.kind === 'bolt') {
      line(g,f.x,f.y,(f.x+f.tx)/2+5,(f.y+f.ty)/2-7,f.color,2);
      line(g,(f.x+f.tx)/2+5,(f.y+f.ty)/2-7,f.tx,f.ty,f.color,2);
    } else if (f.kind === 'spark') {
      const distance = f.age * (1 - u * .32);
      const x = f.x + f.vx * distance, y = f.y + f.vy * distance;
      line(g, x, y, x - f.vx * .044 * (1 - u), y - f.vy * .044 * (1 - u), f.color, 1.8);
    } else if (f.kind === 'ring') {
      g.lineWidth = 1 + (1 - u) * 3;
      circle(g, f.x, f.y, 7 + (f.radius - 7) * (1 - (1 - u) ** 2), f.color);
    } else if (f.kind === 'shell') {
      enemy(g, { x: f.x, y: f.y, facing: f.angle, type: f.enemy, id: f.id, hp: 0, maxHp: 1, flash: HIT_FLASH }, t, s.reducedEffects);
    } else {
      g.translate(f.x, f.y - 29 * (1 - (1 - u) ** 2)); g.textAlign = 'center';
      const scale = 1 + .32 * Math.sin(Math.min(1, u * 3.2) * Math.PI); g.scale(scale, scale);
      g.lineWidth = 3; g.strokeStyle = '#0a1824'; g.font = 'bold 15px Consolas, monospace';
      g.strokeText('−' + f.damage, 0, 0); label(g, '−' + f.damage, 0, 0, f.color, 15, true);
      if (f.combo >= 3 && f.combo % 3 === 0) label(g, f.combo + ' CHAIN', 0, 11, C.gold, 9, true);
    }
    g.restore();
  }

  function drawEffects(s, dt, t) {
    for (let i = effects.length - 1; i >= 0; i--) {
      const f = effects[i];
      drawForegroundEffect(f, s, t);
      f.age += dt;
      if (f.age >= f.life) { pool.push(f); effects.splice(i, 1); }
    }
  }
  function draw(s, t, dt) {
    if ((window.devicePixelRatio || 1) !== pixelRatio) resize();
    if (s.mode !== 'playing' && s.mode !== 'upgrade') {
      g.drawImage(backdrop, 0, 0);
      coverArt(g, t, s.mode);
      return;
    }
    g.save();
    g.beginPath(); g.rect(0, 56, 960, 484); g.clip();
    g.translate(s.feedback.shake * Math.sin(t * 69), s.feedback.shake * 0.8 * Math.sin(t * 83));
    arena(g, nebula, s, t);
    drawShockfronts(s.reducedEffects);
    for (const p of s.pylons) drawPylon(g, p, t);
    for (const w of s.crescents) {
      g.save(); g.translate(w.x,w.y); g.rotate(w.angle); g.beginPath(); g.arc(-8,0,22,-1.15,1.15);
      g.lineWidth=4; g.strokeStyle=C.teal; g.stroke(); g.restore();
    }
    for (const e of s.enemies) if (e.state === 'telegraph') drawWarning(g, e, s.wave);
    for (const b of s.bullets) {
      line(g, b.x, b.y, b.x - 10 * Math.cos(b.facing), b.y - 10 * Math.sin(b.facing), '#ff846a8c', 4);
      circle(g, b.x, b.y, 4.5, '#ff9369', true); circle(g, b.x, b.y, 2.3, '#fff1af', true);
    }
    for (const e of s.enemies) enemy(g, e, t, s.reducedEffects);
    drawPlayer(g, s.player, s.elapsed, s.reducedEffects);
    drawEffects(s, dt, t);
    g.restore();
    if (s.clearTime > 0) {
      const fade = 1 - s.clearTime / (s.bossPhase ? BOSS_CLEAR_TIME : CLEAR_TIME);
      g.save(); g.globalAlpha = fade * fade * .56; g.fillStyle = C.space; g.fillRect(0, 56, 960, 484); g.restore();
    }
    if (s.mode === 'upgrade') {
      menuAge += dt;
      const mix = Math.min(1, menuAge / .24);
      g.save(); g.globalAlpha = .56 + .35 * mix; g.fillStyle = C.space; g.fillRect(0, 56, 960, 484);
      g.globalAlpha = mix; coverArt(g, t, s.mode); g.restore();
    }
    if (waveBanner > 0) {
      g.save(); g.globalAlpha = Math.min(1, waveBanner * 2);
      g.textAlign = 'center'; label(g, '第 ' + s.wave + ' 波 / WAVE ' + s.wave, 480, s.bossPhase ? 122 : 110, '#9bf5dc', 22, true); g.restore();
      waveBanner -= dt;
    }
    hud(g, s);
    if (s.mode !== 'playing') return;
    if (s.wave === 1 && s.elapsed < 6) {
      g.save(); g.globalAlpha = Math.min(1, s.elapsed*4, 6-s.elapsed);
      g.fillStyle = '#0b1926e8'; g.fillRect(75,58,810,25); g.textAlign='center';
      label(g, 'WASD 移动 / MOVE  ·  Space 三连斩 / 3-HIT SLASH  ·  Shift 冲刺 / DASH  ·  斩击晶柱清弹 / CHARGE PYLONS',480,75,C.ice,12);
      g.restore();
    }
    if (s.bossPhase) {
      const boss = s.enemies.find(e => e.type === 'boss');
      g.fillStyle='#0b1522'; g.fillRect(160,58,640,35);
      label(g,'星骸首领 / STAR SOVEREIGN   ·   PHASE '+s.bossPhase,176,73,C.gold,12,true);
      line(g,176,84,784,84,'#4e3d4a',5);
      if (boss) line(g,176,84,176+608*boss.hp/boss.maxHp,84,C.gold,5);
    }
  }
  return { onEvent, draw };
}
