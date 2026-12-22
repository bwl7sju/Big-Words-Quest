// Checks the Side Quests list: node side-quests/tests/quests.check.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const grab = name => { const i = src.indexOf('const ' + name + '='); const j = src.indexOf('];\n', i); return eval(src.slice(i + name.length + 7, j + 1)); };
const QUESTS = grab('QUESTS'), GROUPS = grab('GROUPS');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const NEW = ['computer-science','astrology','physics','ecology','psychology','sociology','economics','anthropology','mathematics','logic','statistics','geography','environmental-science','genetics','microbiology','zoology','astronomy','meteorology','biophysics'];
const ids = QUESTS.map(q => q.id);
ok(QUESTS.length === 39, '39 quests (got ' + QUESTS.length + ')');
ok(new Set(ids).size === ids.length, 'unique ids');
NEW.forEach(id => ok(ids.includes(id), 'has ' + id));
ok(!ids.includes('prefix') && !ids.includes('suffix'), 'no prefix/suffix quests');
ok(!GROUPS.includes('Word parts'), 'no Word parts group');
QUESTS.forEach(q => {
  ok(q.name && q.c && q.blurb, q.id + ' has name, colour, blurb');
  ok(GROUPS.includes(q.grp), q.id + ' group ' + q.grp + ' exists');
  ok(q.w.length === 5, q.id + ' has 5 words');
  q.w.forEach((w, i) => {
    ok(w.length === 8 && w.every(s => typeof s === 'string' && s.trim()), q.id + ' word ' + i + ' has 8 fields');
    ok(new Set(w.slice(3, 7).map(s => s.toLowerCase())).size === 4, q.id + ' word ' + i + ' has 4 distinct answers');
  });
});
GROUPS.forEach(g => ok(QUESTS.some(q => q.grp === g), 'group ' + g + ' not empty'));
const spells = QUESTS.flatMap(q => q.w.map(w => w[7]));
ok(new Set(spells).size === spells.length, 'spell names unique');
console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
