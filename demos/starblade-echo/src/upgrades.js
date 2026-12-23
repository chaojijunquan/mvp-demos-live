import { ENEMIES, PLAYER, PYLON_RADIUS, UPGRADES } from './constants.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const level = (s, id) => s.upgrades.filter(key => key === id).length;

export function choicesFor(s) {
  const deck = ['wave_edge', 'dash_echo', 'aegis_pulse', 'parry_arc', 'phase_focus', 'crit_tempo'];
  const offset = ((s.wave - 1) * 3 + Math.floor((s.wave - 1) / 2)) % deck.length;
  const rotated = deck.slice(offset).concat(deck.slice(0, offset));
  return rotated.sort((a, b) => level(s, a) - level(s, b)).slice(0, 3);
}

export function equip(s, id) {
  if (!Object.hasOwn(UPGRADES, id)) return;
  s.upgrades.push(id);
  if (id === 'aegis_pulse') {
    const p = s.player;
    if (p.hp < p.maxHp) p.hp++;
    else p.shield++;
    p.dashCooldown = Math.max(0.35, p.dashCooldown * 0.82);
  }
}

export function inSector(p, target, radius, arc) {
  const dx = target.x - p.x, dy = target.y - p.y, d = Math.hypot(dx, dy);
  const bearing = Math.atan2(dy, dx) - p.facing;
  const offset = Math.abs(Math.atan2(Math.sin(bearing), Math.cos(bearing)));
  const edge = Math.max(0, offset - arc / 2);
  const along = Math.max(0, Math.min(radius, d * Math.cos(edge)));
  return Math.hypot(d * Math.cos(edge) - along, d * Math.sin(edge)) <= target.radius;
}

export function slashBuild(s, strike, emit, hitGroup) {
  const p = s.player, heavy = p.comboStep === 3;
  const parry = level(s, 'parry_arc');
  if (parry) {
    s.bullets = s.bullets.filter(b => {
      if (!inSector(p, { ...b, radius: 4 }, p.slashRadius + 8 * parry, strike.arc)) return true;
      p.energy = Math.min(100, p.energy + 15);
      emit('parry', { x: b.x, y: b.y, energy: p.energy });
      return false;
    });
  }
  const blade = level(s, 'wave_edge');
  if (heavy && blade) {
    s.crescents.push({ x: p.x, y: p.y, angle: p.facing, life: 0.78, damage: 1 + blade, touched: [] });
    emit('crescent', { x: p.x, y: p.y });
  }
  if (heavy && s.combo >= 8 && level(s, 'crit_tempo')) {
    const radius = 99 + 8 * level(s, 'crit_tempo');
    const targets = nearby(s, p, radius);
    emit('arc', { x: p.x, y: p.y, radius, targets: targets.map(e => ({ x: e.x, y: e.y })) });
    hitGroup(targets, 1, p, 'arc', true);
  }
  for (const pillar of s.pylons) {
    if (pillar.cd > 0 || !inSector(p, pillar, p.slashRadius, strike.arc)) continue;
    pillar.charge++;
    emit('pylon_charge', { x: pillar.x, y: pillar.y, charge: pillar.charge });
    if (pillar.charge !== 3) continue;
    pillar.charge = 0;
    pillar.cd = 10;
    const previous = s.bullets.length;
    s.bullets = s.bullets.filter(b => distance(b, pillar) > PYLON_RADIUS);
    emit('resonance', { x: pillar.x, y: pillar.y, radius: PYLON_RADIUS, cleared: previous - s.bullets.length });
    hitGroup(nearby(s, pillar, PYLON_RADIUS), 4, pillar, 'resonance', true);
  }
}

function nearby(s, point, radius) {
  return s.enemies.filter(e => e.hp > 0 && distance(e, point) <= radius + ENEMIES[e.type].radius);
}

export function advanceCrescents(s, dt, hitGroup) {
  s.crescents = s.crescents.filter(w => {
    const dx = Math.cos(w.angle), dy = Math.sin(w.angle), travel = Math.min(dt, w.life) * 330;
    const targets = s.enemies.filter(e => {
      if (e.hp <= 0 || w.touched.includes(e.id)) return false;
      const x = e.x - w.x, y = e.y - w.y;
      const along = Math.min(travel, Math.max(0, dx * x + dy * y));
      return Math.hypot(x - along * dx, y - along * dy) <= 14 + ENEMIES[e.type].radius;
    });
    w.touched.push(...targets.map(e => e.id));
    hitGroup(targets, w.damage, w, 'crescent', false);
    w.x += travel * dx; w.y += travel * dy; w.life -= dt;
    return w.life > 0;
  });
}

export function dashExit(s, emit, hitGroup) {
  const echo = level(s, 'dash_echo');
  if (!echo) return;
  const radius = 65 + 9 * echo;
  emit('echo', { x: s.player.x, y: s.player.y, radius });
  hitGroup(nearby(s, s.player, radius), echo, s.player, 'echo', false);
}

export function focusOnDodge(s, emit) {
  const p = s.player;
  if (!level(s, 'phase_focus') || p.focusTriggered) return;
  const graze = s.bullets.some(b => distance(p, b) <= PLAYER.radius + 25)
    || s.enemies.some(e => {
      if (e.hp <= 0) return false;
      const d = distance(p, e), imminent = e.state === 'telegraph' && e.timer <= 0.15;
      if (e.state === 'charge') return d <= PLAYER.radius + ENEMIES[e.type].radius + 22;
      if (!imminent) return false;
      if (e.attack === 'cross') {
        const x = p.x - e.x, y = p.y - e.y, c = Math.cos(e.facing), n = Math.sin(e.facing);
        return Math.min(Math.abs(x*c + y*n), Math.abs(y*c - x*n)) <= 27;
      }
      if (e.type === 'crusher' || e.type === 'pulse_mine' || e.attack === 'shift')
        return d <= ENEMIES[e.type].blastRadius + PLAYER.radius + 12;
      const dx = p.x - e.x, dy = p.y - e.y, c = Math.cos(e.facing), n = Math.sin(e.facing);
      return dx*c + dy*n >= 0 && d < 135 && Math.abs(dy*c - dx*n) < 25;
    });
  if (graze) { p.focusTime = 0.35; p.focusTriggered = true; emit('focus', { x: p.x, y: p.y }); }
}

export function slashTiming(s) {
  return s.combo >= 8 && level(s, 'crit_tempo') ? PLAYER.slashCooldown / 1.18 : PLAYER.slashCooldown;
}
