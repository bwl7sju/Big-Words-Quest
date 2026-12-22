// Checks the quest data: node tools/check-quests.js [--partial] [id...]
// --partial allows unfinished lists (a multiple of 5 words). Ids limit the per-file checks to those quests.
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), dir = path.join(root, 'data', 'quests');
const args = process.argv.slice(2), partial = args.includes('--partial');
const only = args.filter(a => a !== '--partial');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const done = () => { console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0); };

const page = fs.readFileSync(path.join(root, 'side-quests', 'index.html'), 'utf8');
const GROUPS = eval(page.match(/const GROUPS=(\[.*?\]);/s)[1]);
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort() : [];
const quests = [];
files.forEach(f => {
  try { quests.push({file: f.slice(0, -5), ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))}); }
  catch (e) { ok(false, f + ' is not valid JSON: ' + e.message); }
});
const text = s => typeof s === 'string' && s.trim() !== '';
const lower = s => String(s).trim().toLowerCase();
const clean = v => typeof v === 'string' ? !/[^\P{Cc}\n\r]/u.test(v) : !v || typeof v !== 'object' || Object.values(v).every(clean);
// answers, questions and meanings are plain text: the pages escape them when they print them
const plain = v => !/&(#\d+|#x[\da-f]+|[a-z][a-z\d]*);|[<>]/i.test(String(v));
const distinct = list => new Set(list.map(lower)).size === list.length;
const picked = q => !only.length || only.includes(q.file);
only.forEach(id => ok(quests.some(q => q.file === id), 'no data file for ' + id));

// whole list
ok(files.length === 39 || only.length > 0, '39 quest files (got ' + files.length + ')');
if (!only.length) {
  const NEW = ['computer-science','astrology','physics','ecology','psychology','sociology','economics','anthropology','mathematics','logic','statistics','geography','environmental-science','genetics','microbiology','zoology','astronomy','meteorology','biophysics'];
  NEW.forEach(id => ok(quests.some(q => q.id === id), 'has ' + id));
  ok(!quests.some(q => q.id === 'prefix' || q.id === 'suffix'), 'no prefix/suffix quests');
  ok(!GROUPS.includes('Word parts'), 'no Word parts group');
  GROUPS.forEach(g => ok(quests.some(q => q.grp === g), 'group ' + g + ' not empty'));
}

// each quest
quests.filter(picked).forEach(q => {
  const id = q.file;
  ok(q.id === id, id + ' id matches file name');
  ok(clean(q), id + ' has no control characters');
  ok(text(q.name) && text(q.c) && text(q.blurb), id + ' has name, colour, blurb');
  ok(GROUPS.includes(q.grp), id + ' group ' + q.grp + ' exists');
  ok(Array.isArray(q.src) && q.src.length > 0, id + ' has sources');
  (q.src || []).forEach(s => ok(text(s.title) && String(s.url).startsWith('https://en.wikipedia.org/wiki/'), id + ' source ' + s.url + ' is a titled Wikipedia link'));
  const w = Array.isArray(q.w) ? q.w : [];
  if (partial) ok(w.length >= 5 && w.length % 5 === 0 && w.length <= 100, id + ' word count is a multiple of 5 (got ' + w.length + ')');
  else ok(w.length === 100, id + ' has 100 words (got ' + w.length + ')');
  w.forEach((e, i) => {
    const at = id + ' word ' + i + ' (' + e.word + ')';
    const set = Math.floor(i / 5), trivia = set === 0 || i % 5 < 2;
    const fields = trivia ? ['word', 'meaning', 'q', 'a', 'spell'].concat(set ? ['src'] : []) : ['word', 'meaning'];
    ok(Object.keys(e).sort().join() === fields.slice().sort().join(), at + ' should have exactly ' + fields.join(', ') + ' (got ' + Object.keys(e).join(', ') + ')');
    ok(text(e.word) && text(e.meaning), at + ' has word and meaning');
    if (text(e.word) && text(e.meaning)) {
      ok(e.meaning.length <= 140, at + ' meaning is at most 140 characters');
      ok(plain(e.meaning), at + ' meaning has no HTML entities, < or >');
      const escaped = e.word.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      ok(!new RegExp('(?<![\\p{L}\\p{N}])' + escaped + '(e?s)?(?![\\p{L}\\p{N}])', 'iu').test(e.meaning), at + ' meaning contains the word');
    }
    if (!trivia) return;
    ok(text(e.q) && text(e.spell), at + ' has question and spell');
    ok(Array.isArray(e.a) && e.a.length === 4 && e.a.every(text) && distinct(e.a), at + ' has 4 distinct answers');
    ok([e.q, ...(Array.isArray(e.a) ? e.a : [])].every(plain), at + ' question and answers have no HTML entities, < or >');
    if (set) ok(text(e.src), at + ' names its source article');
  });
  ok(distinct(w.map(e => e.meaning)), id + ' meanings are distinct');
});

// unique across the whole game
[['word', 'word'], ['spell', 'spell name']].forEach(([key, label]) => {
  const seen = new Map();
  quests.forEach(q => (q.w || []).forEach(e => {
    if (!text(e[key])) return;
    const k = lower(e[key]), first = seen.get(k);
    if (!first) seen.set(k, q);
    else ok(!picked(q) && !picked(first), label + ' "' + e[key] + '" used twice (' + first.file + ', ' + q.file + ')');
  }));
});
done();
