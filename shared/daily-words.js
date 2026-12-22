// Daily engine: which 5 words of a Side Quest are today's, and what each one asks.
// Used by both pages (window.DW) and by Node (module.exports). Keep it ASCII.
(() => {
const SPELLS = ['Glow!', 'Charm!', 'Sparkle!', 'Burst!', 'Beam!'];

// Whole local calendar days since 2026-12-21, never below 0.
const day = date => Math.max(0, (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(2026, 11, 21)) / 864e5);

const setNo = (q, date) => day(date) % (q.w.length / 5);

// Random numbers that depend only on the key (FNV-1a hash, then mulberry32).
function seeded(key) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return () => {
    let t = h = h + 0x6D2B79F5 | 0;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// 3 different meanings of other words in the same quest.
function wrongMeanings(q, set, i) {
  const pool = [...new Set(q.w.map(w => w[1]))].filter(m => m !== q.w[i][1]);
  const rand = seeded(q.id + ':' + set + ':' + i);
  for (let n = 0; n < 3; n++) {
    const k = n + Math.floor(rand() * (pool.length - n));
    [pool[n], pool[k]] = [pool[k], pool[n]];
  }
  return pool.slice(0, 3);
}

// The 5 items of one set. answers[0] is the right one; the page shuffles what it shows.
const today = (q, set) => q.w.slice(set * 5, set * 5 + 5).map((w, n) => {
  const i = set * 5 + n, [word, meaning, question, a0, a1, a2, a3, spell] = w;
  if (w.length > 2) return {i, word, meaning, question, answers: [a0, a1, a2, a3], spell};
  return {i, word, meaning, question: 'What does \u201C' + word + '\u201D mean?',
    answers: [meaning, ...wrongMeanings(q, set, i)], spell: word + ' ' + SPELLS[i % 5]};
});

const DW = {day, setNo, today};
if (typeof window !== 'undefined') window.DW = DW;
if (typeof module !== 'undefined') module.exports = DW;
})();
