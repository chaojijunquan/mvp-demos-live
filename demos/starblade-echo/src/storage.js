const KEY = 'starblade-echo.records.v2';
const ranks = ['C', 'B', 'A', 'S'];
const empty = () => ({ best_score: 0, best_rank: null, best_combo: 0, clears_count: 0, runs_count: 0 });

export function rankRun(score, wavesCleared, flawless, comboMax) {
  const merit = Math.min(40, score / 190) + Math.min(30, wavesCleared * 5)
    + Math.min(18, flawless * 4.5) + Math.min(12, comboMax * 0.65);
  return merit >= 85 ? 'S' : merit >= 65 ? 'A' : merit >= 36 ? 'B' : 'C';
}

export function createRecords(getStorage = () => null) {
  const data = empty();
  function refresh() {
    try {
      const raw = JSON.parse(getStorage()?.getItem(KEY) || 'null');
      if (!raw || typeof raw !== 'object') return;
      for (const key of Object.keys(data)) {
        if (key === 'best_rank') {
          if (ranks.indexOf(raw[key]) > ranks.indexOf(data[key])) data[key] = raw[key];
        } else if (Number.isSafeInteger(raw[key]) && raw[key] >= 0) {
          data[key] = Math.max(data[key], raw[key]);
        }
      }
    } catch { /* Continue with the session's records when persistent storage is unavailable. */ }
  }
  refresh();
  function save() {
    try { getStorage()?.setItem(KEY, JSON.stringify(data)); } catch { /* Storage can be denied or full. */ }
  }
  return {
    read: () => ({ ...data }),
    start() { refresh(); data.runs_count++; save(); },
    finish(s, cleared) {
      refresh();
      data.best_score = Math.max(data.best_score, s.score);
      data.best_combo = Math.max(data.best_combo, s.comboMax);
      if (ranks.indexOf(s.rank) > ranks.indexOf(data.best_rank)) data.best_rank = s.rank;
      if (cleared) data.clears_count++;
      save();
    },
  };
}
