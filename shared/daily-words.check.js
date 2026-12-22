// Checks the daily engine: node shared/daily-words.check.js
process.env.TZ = 'America/New_York'; // a zone with clock changes; set before any Date use
const fs = require('fs'), path = require('path');
const DW = require('./daily-words.js');
const root = path.resolve(__dirname, '..');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// day count: local calendar days since 2026-12-21
ok(DW.day(new Date(2026, 11, 21, 0, 1)) === 0, 'start day is 0');
ok(DW.day(new Date(2026, 11, 22, 23, 59)) === 1, 'late next day is 1');
ok(DW.day(new Date(2020, 0, 1)) === 0, 'clock before start is day 0');
ok(DW.day(new Date(2027, 5, 1, 0, 0)) === 162, 'midnight across a clock change counts whole days');

// a 100-word quest shaped like a page QUESTS entry: set 0 trivia, later sets 2 trivia + 3 meaning
const q = {id: 'sample', w: Array.from({length: 100}, (_, i) => {
  const e = ['Word' + i, 'Meaning number ' + i];
  return i < 5 || i % 5 < 2 ? e.concat('Question ' + i + '?', 'right' + i, 'b' + i, 'c' + i, 'd' + i, 'Spell ' + i) : e;
})};
ok(DW.setNo(q, new Date(2026, 11, 21)) === 0, 'set 0 on the start day');
ok(DW.setNo(q, new Date(2027, 0, 9)) === 19, 'set 19 on day 19');
ok(DW.setNo(q, new Date(2027, 0, 10)) === 0, 'set cycles to 0 on day 20');

const first = DW.today(q, 0);
ok(same(first.map(x => x.word), ['Word0', 'Word1', 'Word2', 'Word3', 'Word4']), 'set 0 is the first 5 words');
ok(same(first[2], {i: 2, word: 'Word2', meaning: 'Meaning number 2', question: 'Question 2?', answers: ['right2', 'b2', 'c2', 'd2'], spell: 'Spell 2'}), 'trivia item copies its fields');

const meanings = new Set(q.w.map(w => w[1])), spells = ['Glow!', 'Charm!', 'Sparkle!', 'Burst!', 'Beam!'];
let asked = 0; const picks = new Set();
for (let set = 0; set < 20; set++) {
  const items = DW.today(q, set);
  ok(items.length === 5 && items.every((x, n) => x.i === set * 5 + n), 'set ' + set + ' has its 5 words in order');
  ok(same(items, DW.today(q, set)), 'set ' + set + ' is the same when asked twice');
  items.filter(x => q.w[x.i].length === 2).forEach(x => {
    asked++; picks.add(x.answers.slice(1).join());
    ok(x.question === 'What does \u201C' + x.word + '\u201D mean?', 'meaning question ' + x.i);
    ok(x.answers.length === 4 && new Set(x.answers).size === 4, 'meaning item ' + x.i + ' has 4 distinct answers');
    ok(x.answers[0] === x.meaning && x.answers.filter(a => a === x.meaning).length === 1, 'meaning item ' + x.i + ' right answer first, once');
    ok(x.answers.every(a => meanings.has(a)), 'meaning item ' + x.i + ' answers come from the same subject');
    ok(x.spell === x.word + ' ' + spells[x.i % 5], 'meaning item ' + x.i + ' spell');
  });
}
ok(asked === 57, '57 meaning items (got ' + asked + ')');
ok(picks.size > 50, 'wrong meanings vary between items');
const other = DW.today({id: 'other', w: q.w}, 1);
ok(!same(other[2].answers, DW.today(q, 1)[2].answers), 'wrong meanings depend on the quest id');
// repeated meanings in a list never give repeated choices
const dup = {id: 'dup', w: q.w.map((w, i) => i < 5 || i % 5 < 2 ? w : [w[0], 'Shared ' + (i % 4)])};
for (let set = 1; set < 20; set++)
  DW.today(dup, set).filter(x => dup.w[x.i].length === 2).forEach(x => ok(new Set(x.answers).size === 4, 'repeated meanings, item ' + x.i + ' still has 4 distinct answers'));

// both built pages carry the engine, before the script that holds the quests
const src = fs.readFileSync(path.join(__dirname, 'daily-words.js'), 'utf8');
['side-quests', 'word-smash-plus'].forEach(dir => {
  const html = fs.readFileSync(path.join(root, dir, 'index.html'), 'utf8');
  const at = html.indexOf(src);
  ok(at >= 0 && html.indexOf(src, at + 1) < 0, dir + ' has the current engine exactly once');
  ok(at >= 0 && at < html.indexOf('const QUESTS='), dir + ' loads the engine before the quests');
});

console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
