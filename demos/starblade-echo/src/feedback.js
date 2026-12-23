// Distances are world pixels, durations are in seconds.
export const IMPACT = Object.freeze({
  light:    { stop: 0.024, trauma: 0.18, push: 12, stagger: 0.18, sparks: 6 },
  heavy:    { stop: 0.042, trauma: 0.46, push: 29, stagger: 0.32, sparks: 13 },
  kill:     { stop: 0.052, trauma: 0.58, push: 31, stagger: 0.26, sparks: 18 },
  finisher: { stop: 0.068, trauma: 0.78, push: 39, stagger: 0.32, sparks: 30 },
});
export const HIT_FLASH = 0.075;
export function knockback(tier, enemyType) {
  return IMPACT[tier].push * (enemyType === 'crusher' ? 0.5 : 1);
}

export class FeedbackDirector {
  clock = 0;
  stop = 0;
  count = 0;
  trauma = 0;
  grants = [];

  pulse(tier) {
    this.trauma = Math.max(this.trauma, IMPACT[tier].trauma);
  }

  // Reserve entire intervals until their end has left the trailing second.
  // This also bounds windows that cut through the middle of a previous stop.
  strike(tier) {
    const spec = IMPACT[tier];
    this.pulse(tier);
    this.grants = this.grants.filter(g => g.end > this.clock - 1);
    // Ignore reentrant impacts until the previous stop has released the world.
    if (this.grants.length && this.clock <= this.grants.at(-1).end + 1e-9) return 0;
    const reserved = this.grants.reduce((sum, g) => sum + g.duration, 0);
    const extension = Math.min(spec.stop, 0.220 - reserved);
    if (extension <= 1e-9) return 0;
    this.stop += extension;
    this.grants.push({ end: this.clock + this.stop, duration: extension });
    this.count++;
    return extension;
  }

  releaseForDash() {
    // Keep the original rolling reservation, even when player input cuts the stop short.
    this.stop = 0;
  }

  advance(realDt) {
    const frozen = Math.min(this.stop, realDt);
    this.clock += realDt;
    this.stop -= frozen;
    this.trauma = Math.max(0, this.trauma - realDt * 2.1);
    return realDt - frozen;
  }

  view(reduced) {
    return { remaining: this.stop, count: this.count, trauma: this.trauma,
      shake: this.trauma ** 2 * 15 * (reduced ? 0.2 : 1) };
  }
}
