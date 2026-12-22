// Run: node word-smash-plus/tests/plus.check.js  (uses the preinstalled Playwright)
const {chromium} = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const DW = require('../../shared/daily-words.js');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const shots = process.env.SHOTS || '';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
// Side Quests module plays each subject's daily set of 5, like the standalone page.
async function daily(b) {
  const file = path.resolve(__dirname, '..', 'index.html'), html = fs.readFileSync(file, 'utf8');
  const QUESTS = eval(html.match(/const QUESTS=(\[.*?\n\]);/s)[1]);
  const astro = QUESTS.find(q => q.id === 'astronomy'), geo = QUESTS.find(q => q.id === 'geology');
  const same = (a, c) => JSON.stringify(a) === JSON.stringify(c);
  const at = s => new Date(s + '-05:00');
  const errs = [];
  const member = {member: true, since: '2026-12-01', skip: 0, owned: [{id: 'astronomy', month: 1}, {id: 'geology', month: 2}]};
  const open = async (hash, time, {width = 1200, url = 'file://' + file, save} = {}) => {
    const ctx = await b.newContext({viewport: {width, height: 844}, timezoneId: 'America/New_York'});
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(at(time));
    await p.addInitScript(([m, s]) => {
      localStorage.setItem('bwq-age', '"ok"'); localStorage.setItem('bwq-plus', m);
      if (s && !localStorage.getItem('bwq-side-quests')) localStorage.setItem('bwq-side-quests', s);
    }, [JSON.stringify(member), save ? JSON.stringify(save) : null]);
    await p.goto(url + hash); await p.waitForTimeout(300);
    return p;
  };
  const go = async (p, hash) => { await p.evaluate(h => { location.hash = h; }, hash); await p.waitForTimeout(200); };
  const head = p => p.locator('#v-sq .sq-qhead').innerText();
  const studied = p => p.locator('#sqPanel .sq-vocab b').allTextContents();
  const words = set => DW.today(astro, set).map(x => x.word);
  const stored = p => p.evaluate(() => JSON.parse(localStorage.getItem('bwq-side-quests')));
  const wide = p => p.evaluate(() => document.documentElement.scrollWidth);
  const card = (p, id) => p.locator('#sqGroups a[href="#sq-' + id + '"]');
  const playAll = async (p, o, each) => {
    await p.click('#sqBegin');
    for (let n = 0; n < 5; n++) {
      if (each) await each(n);
      await p.click('.sq-opts button[data-o="' + o + '"]'); await p.click('#sqNext');
    }
  };
  // every element's text stays inside its own box, inside the screen
  const contained = p => p.evaluate(() => [...document.querySelectorAll('.sq-word,.sq-vocab li,.sq-opts button span,.sq-fb p,.sq-res li>span:first-child,.sq-srcs')]
    .filter(e => e.offsetParent).every(e => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= innerWidth));

  let p = await open('#sq-astronomy', '2026-12-23T23:59:00');
  const set2 = DW.today(astro, 2);
  ok((await head(p)).includes("Today's 5 words") && (await head(p)).includes('Day 3 of 20'), 'daily: owned quest says Today\'s 5 words, Day 3 of 20');
  ok(same(await studied(p), words(2)), 'daily: study list is today\'s set');
  const links = await p.locator('#sqSrc a').evaluateAll(a => a.map(x => [x.textContent, x.getAttribute('href')]));
  ok((await p.locator('#sqSrc').innerText()).startsWith('Sources') && same(links, astro.src.map(x => [x.title, x.url])), 'daily: Sources links from the quest');
  let asked = true, hidden = true;
  await p.click('#sqBegin');
  for (let n = 0; n < 5; n++) {
    const it = set2[n];
    asked = asked && await p.locator('#sqPanel .sq-word').textContent() === it.word
      && await p.locator('#sqPanel .sq-ques').textContent() === it.question
      && same((await p.locator('.sq-opts button span').allTextContents()).sort(), [...it.answers].sort())
      && await p.locator('.sq-opts button[data-o="0"] span').textContent() === it.answers[0];
    if (astro.w[it.i].length === 2) hidden = hidden && await p.locator('#sqPanel .sq-def').count() === 0;
    if (n === 1) await p.clock.setFixedTime(at('2026-12-24T00:01:00'));
    await p.click('.sq-opts button[data-o="0"]');
    if (n < 4) await p.click('#sqNext');
  }
  await p.waitForTimeout(3600);
  ok(await p.locator('#sqStage .mg-slot.on').count() === 5, 'daily: 5 right answers fill the pentagon');
  await p.click('#sqNext');
  ok(asked, 'daily: every question and its 4 answers come from today(), even past midnight');
  ok(hidden, 'daily: meaning questions do not show the meaning above the choices');
  ok((await head(p)).includes('Day 3 of 20') && same(await p.locator('.sq-res b').allTextContents(), words(2)), 'daily: a quest kept open across midnight keeps its set');
  let s = await stored(p);
  ok(s.best['astronomy:2'] === 5 && s.done.astronomy === 2 && set2.every(x => s.spells['astronomy:' + x.i] === 1), 'daily: best per set, done day and spells per word saved');
  await go(p, 'side-quests');
  ok((await card(p, 'astronomy').innerText()).includes('5/100'), 'daily: hub card shows learned out of 100');
  ok(await card(p, 'astronomy').locator('.sq-pips i').count() === 5 && await card(p, 'astronomy').locator('.sq-pips i.on').count() === 0, 'daily: hub pips are today\'s 5 words');
  ok(!(await card(p, 'astronomy').innerText()).includes('Done today'), 'daily: yesterday\'s set is not done today');
  await go(p, 'sq-astronomy');
  ok((await head(p)).includes('Day 4 of 20') && same(await studied(p), words(3)), 'daily: reopening next day gives the next set');
  await playAll(p, 1);
  await go(p, 'side-quests');
  ok((await card(p, 'astronomy').innerText()).includes('Done today') && await p.locator('.sq-card:not(.locked)').count() === 2, 'daily: finished quest is ticked done today');
  await p.context().close();

  p = await open('#sq-astronomy', '2026-12-23T23:59:00');
  await p.click('#sqBegin'); await p.click('.sq-opts button[data-o="0"]');
  await go(p, 'side-quests'); await go(p, 'sq-astronomy');
  ok(await p.locator('#sqNext').count() === 1 && (await head(p)).includes('Day 3 of 20'), 'daily: leaving and returning the same day resumes the quest');
  await go(p, 'side-quests'); await p.clock.setFixedTime(at('2026-12-24T00:01:00')); await go(p, 'sq-astronomy');
  ok((await head(p)).includes('Day 4 of 20') && same(await studied(p), words(3)), 'daily: returning after midnight gives the new day\'s set');
  await p.context().close();

  // before the start, a 5-word quest, a save from before daily sets
  p = await open('#side-quests', '2026-12-01T12:00:00', {save: {best: {geology: 5}, spells: {}}});
  ok((await card(p, 'geology').innerText()).includes('0/100') && !(await card(p, 'geology').innerText()).includes('Done today'), 'daily: legacy best is ignored');
  await go(p, 'sq-geology');
  ok((await head(p)).includes('Day 1 of ' + geo.w.length / 5), 'daily: quest day count follows its word count');
  await go(p, 'sq-astronomy');
  ok((await head(p)).includes('Day 1 of 20'), 'daily: clock before start is Day 1');
  await p.context().close();

  // answers are escaped wherever they are printed
  const tmp = path.join(os.tmpdir(), 'bwq-plus-escape-' + process.pid + '.html');
  const evil = '<i id="evil">&amp;</i>';
  try {
    fs.writeFileSync(tmp, html.replace("'" + geo.w[0][3].replace(/’/g, '\\u2019') + "'", () => "'" + evil + "'"));
    p = await open('#sq-geology', '2026-12-21T12:00:00', {url: 'file://' + tmp});
    await p.click('#sqBegin');
    ok(await p.locator('.sq-opts button[data-o="0"] span').textContent() === evil, 'daily: answer button shows the answer as text');
    await p.click('.sq-opts button[data-o="1"]');
    ok((await p.locator('#sqFb').textContent()).includes(evil), 'daily: fumble line shows the answer as text');
    await p.click('#sqNext');
    for (let n = 1; n < 5; n++) { await p.click('.sq-opts button[data-o="1"]'); await p.click('#sqNext'); }
    ok((await p.locator('.sq-res').textContent()).includes(evil) && await p.locator('#evil').count() === 0, 'daily: results show the answer as text');
    await p.context().close();
  } finally { fs.rmSync(tmp, {force: true}); }

  // phone: longest choices wrap; a full card fits
  const size = set => DW.today(astro, set).reduce((n, x) => n + x.answers.join('').length, 0);
  const long = [...Array(20).keys()].sort((x, y) => size(y) - size(x))[0];
  const full = {best: {}, spells: Object.fromEntries(astro.w.map((_, i) => ['astronomy:' + i, 1])), done: {astronomy: long}};
  p = await open('#side-quests', '2026-12-21T12:00:00', {width: 390, save: full});
  await p.clock.setFixedTime(new Date(Date.UTC(2026, 11, 21 + long, 17)));
  await go(p, 'home'); await go(p, 'side-quests');
  const fits = await card(p, 'astronomy').evaluate(c => [...c.querySelectorAll('.sq-learned,.tick')].every(e => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= c.getBoundingClientRect().right - 2));
  ok((await card(p, 'astronomy').innerText()).includes('100/100') && fits && await wide(p) <= 390, 'daily: phone card at 100/100 fits');
  if (shots) await p.screenshot({path: shots + '/daily-phone-hub.png'});
  await go(p, 'sq-astronomy');
  let inside = await contained(p), max = await wide(p);
  await playAll(p, 1, async () => { inside = inside && await contained(p); max = Math.max(max, await wide(p)); });
  ok(inside && await contained(p) && max <= 390 && await wide(p) <= 390, 'daily: phone quest with long answers does not scroll sideways');
  if (shots) await p.screenshot({path: shots + '/daily-phone-results.png', fullPage: true});
  await p.context().close();
  ok(errs.length === 0, 'daily: no page errors ' + errs.join(' | '));
}
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 1200, height: 900}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { if (!localStorage.getItem('bwq-age')) localStorage.setItem('bwq-age', '"ok"'); } catch (e) {} });
  await p.goto(URL + '#home'); await p.waitForTimeout(400);
  ok(await p.locator('nav.modes a[href="#side-quests"]').count() === 1, 'nav has Side Quests tab');
  ok(!(await p.content()).toLowerCase().includes('test-prep'), 'no test-prep text anywhere');
  await p.goto(URL + '#side-quests'); await p.waitForTimeout(300);
  ok(await p.locator('.sq-card.locked').count() === 39, 'non-member sees 39 locked quests');
  if (shots) await p.screenshot({path: shots + '/hub-free.png'});
  await p.goto(URL + '#sq-geology'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => location.hash) === '#side-quests', 'locked quest redirects to hub');
  await p.goto(URL + '#plus'); await p.waitForTimeout(300);
  ok(await p.getByText('A new Side Quest every month until you\u2019ve collected all 39').count() >= 1, 'perk text present');
  if (shots) await p.screenshot({path: shots + '/plus-free.png'});
  await p.click('#sqJoin'); await p.waitForTimeout(300);
  let owned = await p.evaluate(() => JSON.parse(localStorage.getItem('bwq-plus')).owned);
  ok(owned.length === 1 && owned[0].month === 1, 'join gives month 1 quest');
  if (shots) await p.screenshot({path: shots + '/joined.png'});
  for (let i = 0; i < 45; i++) { const btn = p.locator('#sqSkip'); if (await btn.isDisabled()) break; await btn.click(); }
  owned = await p.evaluate(() => JSON.parse(localStorage.getItem('bwq-plus')).owned);
  ok(owned.length === 39 && new Set(owned.map(o => o.id)).size === 39, 'skipping collects all 39, no duplicates');
  ok(await p.locator('#sqSkip').isDisabled(), 'skip disabled after 39');
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('bwq-plus')); s.owned = s.owned.slice(0, 3); s.skip = 2; localStorage.setItem('bwq-plus', JSON.stringify(s)); });
  const first = owned[0].id;
  await p.goto(URL + '#sq-' + first); await p.waitForTimeout(500);
  ok(await p.evaluate(() => location.hash) === '#sq-' + first && await p.locator('#sqBegin').count() === 1, 'member can open owned quest');
  await p.click('#sqBegin'); await p.click('.sq-opts button[data-o="0"]'); await p.waitForTimeout(500);
  if (shots) await p.screenshot({path: shots + '/cast.png'});
  await p.click('#sqNext'); await p.click('.sq-opts button[data-o="1"]'); await p.waitForTimeout(700);
  if (shots) await p.screenshot({path: shots + '/fumble.png'});
  await p.goto(URL + '#side-quests'); await p.waitForTimeout(300);
  ok(await p.locator('.sq-card:not(.locked)').count() === 3, 'hub shows 3 owned quests');
  if (shots) await p.screenshot({path: shots + '/hub-member.png', fullPage: true});
  await p.goto(URL + '#plus'); await p.waitForTimeout(200); await p.click('#sqEnd'); await p.waitForTimeout(200);
  await p.goto(URL + '#side-quests'); await p.waitForTimeout(300);
  ok(await p.locator('.sq-card.locked').count() === 39, 'ending membership locks all again');
  const o = await b.newPage(); o.on('pageerror', e => errs.push(e.message));
  await o.addInitScript(() => { localStorage.setItem('bwq-age', '"ok"'); localStorage.setItem('bwq-plus', JSON.stringify({member: true, since: '2026-12-01', skip: 0, owned: [{id: 'prefix', month: 1}, {id: 'geology', month: 2}]})); });
  await o.goto(URL + '#side-quests'); await o.waitForTimeout(400);
  const un = await o.locator('.sq-card:not(.locked)').count(), pre = await o.locator('a[href="#sq-prefix"]').count();
  ok(un === 1 && pre === 0, 'old Prefixes quest dropped, member keeps Geology (' + un + ',' + pre + ')');
  ok(!(await o.locator('.sq-grp h2').allTextContents()).includes('Word parts'), 'no Word parts group');
  await o.close();
  await p.evaluate(() => localStorage.setItem('bwq-plus', '{broken'));
  await p.goto(URL + '#side-quests'); await p.waitForTimeout(300);
  ok(await p.locator('.sq-card.locked').count() === 39, 'corrupt membership data treated as free');
  const m = await b.newPage({viewport: {width: 390, height: 844}});
  m.on('pageerror', e => errs.push(e.message));
  await m.addInitScript(() => { localStorage.setItem('bwq-age', '"ok"'); });
  await m.goto(URL + '#plus'); await m.waitForTimeout(300); await m.click('#sqJoin'); await m.waitForTimeout(300);
  await m.goto(URL + '#side-quests'); await m.waitForTimeout(300);
  ok(await m.evaluate(() => document.documentElement.scrollWidth) <= 390, 'no sideways scroll on phone');
  if (shots) await m.screenshot({path: shots + '/phone.png', fullPage: true});
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await daily(b);
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
