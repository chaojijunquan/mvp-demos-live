export const WORLD = Object.freeze({ width: 960, height: 540, margin: 20, hud: 62 });
export const PLAYER = Object.freeze({
  hp: 5, radius: 11, speed: 218, slashRadius: 60, chainWindow: 0.75, bufferWindow: 0.12,
  slashCooldown: 0.32, slashTime: 0.18, damageGrace: 0.6,
  dashDistance: 106, dashTime: 0.16, dashGrace: 0.2, dashCooldown: 1.12,
});
export const STRIKES = [105, 115, 145].map((degrees, i) => ({
  arc: degrees * Math.PI / 180, damage: i === 2 ? 2 : 1,
}));
export const CLEAR_TIME = 0.55;
const threeShots = [-0.21, 0, 0.21], fiveShots = [-0.36, -0.18, 0, 0.18, 0.36];
export const volleyAngles = wave => wave >= 4 ? fiveShots : threeShots;
export const ENEMIES = {
  stalker: { hp: 2, radius: 13, speed: 110, reach: 134, windup: 0.55, recovery: 0.47,
    chargeTime: 0.36, chargeSpeed: 467, points: 45 },
  orbiter: { hp: 3, radius: 16, speed: 78, reach: 285, windup: 0.7, recovery: 1.47,
    bulletSpeed: 200, points: 80 },
  crusher: { hp: 6, radius: 21, speed: 90, reach: 111, windup: 0.76, recovery: 1.12,
    blastRadius: 122, points: 140 },
  pulse_mine: { hp: 4, radius: 15, speed: 92, reach: 90, windup: 0.75, recovery: 1.48, blastRadius: 116, points: 90 },
  boss: { hp: 140, radius: 32, speed: 71, reach: 290, windup: 0.90, recovery: 1.0,
    chargeTime: 0.48, chargeSpeed: 420, blastRadius: 98, bulletSpeed: 176, points: 850 },
};
export const BOSS_CLEAR_TIME = 0.75;
export const BOSS_FAN = [-0.59, -0.395, -0.2, 0, 0.2, 0.395, 0.59];
export const PYLON_RADIUS = 144;
export const WAVES = [
  { stalker: 3 }, { stalker: 3, crusher: 1, orbiter: 1 }, { stalker: 3, pulse_mine: 2, orbiter: 1 },
  { stalker: 4, crusher: 1, orbiter: 2, pulse_mine: 1 }, { stalker: 4, crusher: 2, orbiter: 2, pulse_mine: 2 },
  { boss: 1 },
];
export const UPGRADES = {
  wave_edge: { name: '星刃剑气 / Crescent', detail: '三斩穿透波 · Third slash pierces' },
  dash_echo: { name: '残影瞬斩 / Echo', detail: '冲刺落点环斩 · Burst on dash exit' },
  parry_arc: { name: '斩弹反制 / Parry', detail: '斩弹 +15 能量，45 增伤 · Cut shots: 45 charge +1 DMG' },
  phase_focus: { name: '完美闪避 / Focus', detail: '擦身后暴击 · Near-miss riposte' },
  crit_tempo: { name: '连斩过载 / Tempo', detail: '八连加速、三斩引雷 · Chain 8: haste + arc' },
  aegis_pulse: { name: '星盾回复 / Aegis', detail: '回血或护盾、冲刺提速 · Heal / shield + dash' },
};
export const COLORS = {
  space: '#060f1c', grid: '#173242', teal: '#53f2d2', ice: '#c1f5e5', gold: '#ffce78',
  stalker: '#ff795f', orbiter: '#ffad60', crusher: '#ff587b', dim: '#78929c', pulse_mine: '#ed8ad9', boss: '#ffc578',
};
