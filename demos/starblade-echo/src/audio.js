// Frequency sweeps are scheduled against the audio clock, independent of rendering.
const CUES = {
  slash: [[0, 670, 139, 0.09, 'sawtooth', 0.035]],
  heavySlash: [[0, 490, 72, 0.16, 'sawtooth', 0.064], [0, 130, 51, 0.12, 'sine', 0.11]],
  light: [[0, 155, 57, 0.09, 'triangle', 0.19], [0, 1300, 330, 0.06, 'square', 0.025]],
  kill: [[0.025, 370, 117, 0.15, 'sawtooth', 0.045], [0.05, 760, 890, 0.1, 'sine', 0.07]],
  heavy: [[0, 132, 48, 0.18, 'triangle', 0.25], [0.008, 1620, 280, 0.085, 'square', 0.032]],
  finisher: [[0, 127, 38, 0.33, 'sine', 0.26], [0.016, 1150, 180, 0.15, 'sawtooth', 0.065],
    [0.09, 655, 985, 0.29, 'triangle', 0.1]],
  chain: [[0.035, 460, 580, 0.1, 'sine', 0.065]],
  mine_warn: [[0,650,690,.065,'sine',.08],[.14,780,820,.085,'triangle',.07]],
  mine_pulse: [[0,220,65,.22,'triangle',.18],[.03,620,310,.12,'sine',.075]],
  pylon_charge: [[0,440,660,.13,'sine',.10]],
  resonance: [392, 494, 587].map((hz,i)=>[i*.033,hz,hz*1.5,.28,'triangle',.092]),
  parry: [[0,1420,790,.09,'square',.028],[0,920,1310,.11,'sine',.075]],
  boss_shift: [[0,110,39,.42,'sine',.23],[.08,294,147,.3,'triangle',.12]],
  laser: [[0,850,190,.18,'sawtooth',.055]],
  rank: [392,494,587,784].map((hz,i)=>[.32+i*.1,hz,hz,.20,'sine',.07]),
  telegraph: [[0, 420, 575, 0.07, 'sine', 0.058], [0.09, 575, 690, 0.065, 'triangle', 0.041]],
  dash: [[0, 125, 710, 0.14, 'triangle', 0.11]],
  player_damage: [[0, 190, 45, 0.28, 'sawtooth', 0.1]],
  upgrade: [[0, 392, 523, 0.14, 'sine', 0.12], [0.1, 659, 784, 0.22, 'triangle', 0.1]],
  victory: [523, 659, 784, 1046].map((f, i) => [i * 0.11, f, f, 0.28, 'triangle', 0.12]),
  defeat: [330, 247, 146].map((f, i) => [i * 0.15, f, f * 0.81, 0.32, 'triangle', 0.12]),
};

export function createAudio(host = globalThis) {
  let context, master, resuming = false, muted = false, produced = false;
  function unlock() {
    try {
      if (!context) {
        const Context = host.AudioContext || host.webkitAudioContext;
        if (!Context) return;
        context = new Context();
        master = context.createGain();
        master.gain.value = muted ? 0 : 0.58;
        master.connect(context.destination);
      }
      if (context.state !== 'running' && !resuming) {
        resuming = true;
        Promise.resolve(context.resume()).catch(() => {}).finally(() => { resuming = false; });
      }
    } catch { resuming = false; }
  }

  let lastWarning = -Infinity;
  function play(event) {
    let type = typeof event === 'string' ? event : event.type;
    if (typeof event !== 'string' && (type === 'hit' || type === 'kill')) return; // One impact cue per swing.
    if (type === 'hit') type = 'light';
    if (type === 'telegraph' && event.enemy === 'pulse_mine') type = 'mine_warn';
    if (type === 'impact') type = event.tier;
    if (type === 'slash' && event.step === 3) type = 'heavySlash';
    if (!master || context.state !== 'running' || muted || !CUES[type]) return;
    try {
      if (type === 'telegraph' || type === 'mine_warn') {
        if (context.currentTime - lastWarning < 0.1) return;
        lastWarning = context.currentTime;
      }
      const pitch = type === 'rank' ? ({ S: 1.33, A: 1.12, B: 1, C: .84 }[event.rank] || 1) : type === 'chain' ? 1 + Math.min(15, event.combo || 0) * 0.034 : 1;
      for (const [delay, start, end, duration, shape, volume] of CUES[type]) {
        const t = context.currentTime + delay;
        const osc = context.createOscillator(), envelope = context.createGain();
        osc.type = shape;
        osc.frequency.setValueAtTime(start * pitch, t);
        osc.frequency.exponentialRampToValueAtTime(end * pitch, t + duration);
        envelope.gain.setValueAtTime(0.0001, t);
        envelope.gain.exponentialRampToValueAtTime(volume, t + 0.005);
        envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration);
        osc.connect(envelope);
        envelope.connect(master);
        osc.onended = () => { osc.disconnect(); envelope.disconnect(); };
        osc.start(t);
        osc.stop(t + duration + 0.01);
        produced = true;
      }
      if (event.type === 'impact' && event.combo >= 3 && event.combo % 3 === 0) play({ type: 'chain', combo: event.combo });
    } catch { /* Device changes can interrupt an AudioContext mid-cue. */ }
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.58;
    return muted;
  }
  return Object.freeze({ unlock, play, toggleMute, isMuted: () => muted, hasAudio: () => produced });
}
