// Run: node shared/magic.check.js   Checks wand stars, star pentagon and shooting star on both pages,
// the daily 5-word sets on Side Quests, and its free sample (Astronomy only, the rest locked).
const {chromium} = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const root = path.resolve(__dirname, '..');
const DW = require('./daily-words.js');
const shots = process.env.SHOTS || '';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
async function run(b, name, url, prep, sel) {
  const p = await b.newPage({viewport: {width: 1200, height: 900}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(prep);
  await p.goto(url); await p.waitForTimeout(700);
  const stage = sel.stage;
  ok(await p.locator(stage + ' .mg-penta .mg-slot').count() === 5, name + ': pentagon has 5 star slots');
  ok(await p.locator(stage + ' .mg-slot.on').count() === 0, name + ': no stars before answering');
  await p.waitForTimeout(2600);
  ok(await p.evaluate(() => window.MG && window.MG.spawned > 0), name + ': idle wand throws random stars');
  await p.click(sel.begin);
  for (let i = 0; i < 4; i++) {
    await p.click(sel.opt + '[data-o="0"]'); await p.waitForTimeout(250);
    ok(await p.locator(stage + ' .mg-slot.on').count() === i + 1, name + ': star ' + (i + 1) + ' fills on right answer');
    await p.click(sel.next);
  }
  await p.click(sel.opt + '[data-o="0"]'); await p.waitForTimeout(1500);
  ok(await p.locator(stage + ' .mg-shoot').count() === 1, name + ': all 5 stars turn into a shooting star');
  if (shots) await p.screenshot({path: shots + '/' + name + '-shoot.png'});
  await p.waitForTimeout(1800);
  ok(await p.locator(stage + ' .mg-slot.on').count() === 5, name + ': 5 stars shown again after the shooting star');
  await p.click(sel.next); await p.waitForTimeout(300);
  await p.click(sel.again); await p.waitForTimeout(300);
  await p.click(sel.begin); await p.click(sel.opt + '[data-o="1"]'); await p.waitForTimeout(400);
  ok(await p.locator(stage + ' .mg-slot.on').count() === 0, name + ': a miss leaves the star empty');
  if (shots) await p.screenshot({path: shots + '/' + name + '-miss.png'});
  const m = await b.newPage({viewport: {width: 390, height: 844}});
  m.on('pageerror', e => errs.push(e.message)); await m.addInitScript(prep);
  await m.goto(url); await m.waitForTimeout(500); await m.click(sel.begin);
  await m.click(sel.opt + '[data-o="0"]'); await m.waitForTimeout(600);
  ok(await m.evaluate(() => document.documentElement.scrollWidth) <= 390, name + ': no sideways scroll on phone');
  if (shots) await m.screenshot({path: shots + '/' + name + '-phone.png'});
  ok(errs.length === 0, name + ': no page errors ' + errs.join(' | '));
}
// The standalone page is the free sample: Astronomy plays, the other subjects are locked behind Word Smash+.
async function teaser(b) {
  const file = root + '/side-quests/index.html', html = fs.readFileSync(file, 'utf8');
  const QUESTS = eval(html.match(/const QUESTS=(\[.*?\n\]);/s)[1]);
  const locked = QUESTS.filter(q => q.id !== 'astronomy'), plus = '../word-smash-plus/#plus';
  const p = await b.newPage({viewport: {width: 390, height: 844}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  // a save shared with Word Smash+ that holds progress in locked subjects
  await p.addInitScript(() => localStorage.setItem('bwq-side-quests', JSON.stringify({best: {'geology:0': 5}, spells: {'geology:0': 1, 'astronomy:0': 1}, done: {}})));
  const go = async hash => { await p.evaluate(h => { location.hash = h; }, hash); await p.waitForTimeout(150); };
  const on = () => p.locator('section.view.on').getAttribute('id');
  // text of everything on the page that is not a script or style, hidden views included
  const rendered = () => p.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll('script,style').forEach(x => x.remove()); return c.innerHTML; });
  // strings only a locked subject has: meanings, questions and spells
  const free = JSON.stringify(QUESTS.find(q => q.id === 'astronomy').w);
  const secret = locked.flatMap(q => q.w.flatMap(w => [w[1], w[2], w[7]])).filter(x => x && !free.includes(x));
  let leaks = [];
  const scan = async () => { const t = await rendered(); leaks = leaks.concat(secret.filter(x => t.includes(x))); };

  await p.goto('file://' + file + '#q-geology'); await p.waitForTimeout(200);
  ok(await on() === 'v-map' && await p.locator('#qPanel > *').count() === 0, 'teaser: a link to a locked quest shows the map');
  ok(await p.locator('#groups .qc').count() === QUESTS.length && await p.locator('#groups .qc.locked').count() === locked.length, 'teaser: ' + locked.length + ' cards locked');
  ok(await p.locator('#groups a[href^="#q-"]').count() === 1 && await p.locator('#groups a[href="#q-astronomy"]').count() === 1, 'teaser: only Astronomy can be opened');
  const cards = await p.locator('#groups .qc.locked').evaluateAll(c => c.map(x => ({
    name: x.querySelector('h3').textContent, blurb: x.querySelector('p').textContent, lock: !!x.querySelector('svg'),
    link: x.querySelector('a')?.getAttribute('href'), label: x.querySelector('a')?.textContent})));
  ok(locked.every(q => cards.some(c => c.name === q.name && c.blurb === q.blurb)) && cards.every(c => c.lock && c.link === plus && c.label === 'Join Word Smash+'),
    'teaser: locked cards show name, blurb, lock and a Join Word Smash+ link');
  ok((await p.locator('#v-map .hero .lead').innerText()).includes('Astronomy is free') && (await p.locator('footer').innerText()).includes('Join Word Smash+ to play all ' + QUESTS.length + ' subjects'),
    'teaser: intro and footer describe the free sample');
  ok(await p.locator('footer a[href="' + plus + '"]').count() === 1, 'teaser: footer links to Word Smash+');
  ok(await p.locator('#spellCount').textContent() === '1' && await p.locator('#tSpells').textContent() === '1' && await p.locator('#tQuests').textContent() === '0',
    'teaser: tallies count Astronomy only');
  ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 390, 'teaser: no sideways scroll on phone');
  if (shots) await p.screenshot({path: shots + '/teaser-phone.png'});
  await scan();
  for (const hash of ['words', 'spellbook', 'q-astronomy']) { await go(hash); await scan(); }
  await go('q-geology');
  ok(await on() === 'v-map', 'teaser: moving to a locked quest shows the map');
  await go('q-astronomy'); await p.click('#begin');
  for (let n = 0; n < 5; n++) { await p.click('.opts button[data-o="0"]'); await p.click('#nxt'); }
  ok(await p.locator('#qPanel a[href^="#q-"]').count() === 0 && await p.locator('#qPanel a[href="' + plus + '"]').count() === 1, 'teaser: results offer Word Smash+, not a locked next quest');
  await scan();
  ok(leaks.length === 0, 'teaser: no locked subject\u2019s words are rendered ' + leaks.slice(0, 3).join(' | '));
  ok((await p.evaluate(() => JSON.parse(localStorage.getItem('bwq-side-quests')))).spells['geology:0'] === 1, 'teaser: progress in locked subjects is kept');
  ok(!html.includes('Big Words+'), 'teaser: no "Big Words+"');
  ok(errs.length === 0, 'teaser: no page errors ' + errs.join(' | '));
  await p.close();
}
// Side Quests daily sets: today's 5 words, fixed when the quest opens.
async function daily(b) {
  const file = root + '/side-quests/index.html', html = fs.readFileSync(file, 'utf8');
  const QUESTS = eval(html.match(/const QUESTS=(\[.*?\n\]);/s)[1]);
  const astro = QUESTS.find(q => q.id === 'astronomy');
  const same = (a, c) => JSON.stringify(a) === JSON.stringify(c);
  const at = s => new Date(s + '-05:00');
  const errs = [];
  const open = async (hash, time, {width = 1200, url = 'file://' + file, save} = {}) => {
    const ctx = await b.newContext({viewport: {width, height: 844}, timezoneId: 'America/New_York'});
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(at(time));
    if (save) await p.addInitScript(s => { if (!localStorage.getItem('bwq-side-quests')) localStorage.setItem('bwq-side-quests', s); }, JSON.stringify(save));
    await p.goto(url + hash); await p.waitForTimeout(200);
    return p;
  };
  const go = async (p, hash) => { await p.evaluate(h => { location.hash = h; }, hash); await p.waitForTimeout(150); };
  const head = p => p.locator('#v-quest .qhead').innerText();
  const studied = p => p.locator('#qPanel .vocab b').allTextContents();
  const stored = p => p.evaluate(() => JSON.parse(localStorage.getItem('bwq-side-quests')));
  const wide = p => p.evaluate(() => document.documentElement.scrollWidth);
  const card = (p, id) => p.locator('#groups a[href="#q-' + id + '"]');
  // The badge text stays inside its own box and clear of the card edge.
  const badgeFits = c => c.evaluate(c => {
    const ini = c.querySelector('.ini'), r = document.createRange(); r.selectNodeContents(ini);
    const t = r.getBoundingClientRect();
    return t.right <= c.getBoundingClientRect().right - 2 && t.width <= ini.getBoundingClientRect().width;
  });
  // Plays the open quest, always picking answer o; calls each(n) while question n is on screen.
  const playAll = async (p, items, o, each) => {
    await p.click('#begin');
    for (let n = 0; n < 5; n++) {
      if (each) await each(n);
      await p.click('.opts button[data-o="' + o + '"]'); await p.click('#nxt');
    }
  };

  // Day 3 of astronomy, a minute before midnight
  let p = await open('#q-astronomy', '2026-12-23T23:59:00');
  const set2 = DW.today(astro, 2);
  ok((await head(p)).includes("Today's 5 words") && (await head(p)).includes('Day 3 of 20'), 'daily: quest says Today\'s 5 words, Day 3 of 20');
  ok(same(await studied(p), set2.map(x => x.word)), 'daily: study list is today\'s set');
  let asked = true, hidden = true;
  await playAll(p, set2, 0, async n => {
    const it = set2[n];
    asked = asked && await p.locator('#qPanel .word').textContent() === it.word
      && await p.locator('#qPanel .ques').textContent() === it.question
      && same((await p.locator('.opts button span').allTextContents()).sort(), [...it.answers].sort())
      && await p.locator('.opts button[data-o="0"] span').textContent() === it.answers[0];
    if (astro.w[it.i].length === 2) hidden = hidden && await p.locator('#qPanel .def').count() === 0;
    if (n === 1) await p.clock.setFixedTime(at('2026-12-24T00:01:00'));
  });
  ok(asked, 'daily: every question and its 4 answers come from today(), even past midnight');
  ok(hidden, 'daily: meaning questions do not show the meaning above the choices');
  ok((await head(p)).includes('Day 3 of 20') && same(await p.locator('.res b').allTextContents(), set2.map(x => x.word)), 'daily: a mid-quest date change keeps the started set');
  let s = await stored(p);
  ok(s.best['astronomy:2'] === 5 && set2.every(x => s.spells['astronomy:' + x.i] === 1), 'daily: best saved per set, spells per word');
  await go(p, 'map');
  ok((await card(p, 'astronomy').innerText()).includes('5/100'), 'daily: map card shows learned out of 100');
  ok(!(await card(p, 'astronomy').innerText()).includes('Done today'), 'daily: yesterday\'s set is not done today');
  await go(p, 'q-astronomy');
  ok((await head(p)).includes('Day 4 of 20') && same(await studied(p), DW.today(astro, 3).map(x => x.word)), 'daily: reopening next day gives the next set');
  await playAll(p, DW.today(astro, 3), 1);
  await go(p, 'map');
  ok((await card(p, 'astronomy').innerText()).includes('Done today'), 'daily: finished quest is ticked done today');
  ok(await p.locator('#tQuests').textContent() === '1', 'daily: a perfect set counts as a cleared quest');
  await p.clock.setFixedTime(at('2027-01-13T09:00:00')); await go(p, 'words'); await go(p, 'map');
  ok(!(await card(p, 'astronomy').innerText()).includes('Done today'), 'daily: same set 20 days later is not ticked');
  await p.reload(); await p.waitForTimeout(200);
  ok((await stored(p)).best['astronomy:2'] === 5, 'daily: per-set best survives a reload');
  await p.context().close();

  // leaving a quest mid-trivia: same day resumes it, a later day brings the new set
  p = await open('#q-astronomy', '2026-12-23T23:59:00');
  await p.click('#begin'); await p.click('.opts button[data-o="0"]');
  await go(p, 'map'); await go(p, 'q-astronomy');
  ok(await p.locator('#nxt').count() === 1 && (await head(p)).includes('Day 3 of 20'), 'daily: leaving and returning the same day resumes the quest');
  await go(p, 'map'); await p.clock.setFixedTime(at('2026-12-24T00:01:00')); await go(p, 'q-astronomy');
  ok((await head(p)).includes('Day 4 of 20') && same(await studied(p), DW.today(astro, 3).map(x => x.word)), 'daily: returning after midnight gives the new day\'s set');
  await p.context().close();

  // 100 of 100: the badge still fits its card
  const full = {best: {}, spells: Object.fromEntries(astro.w.map((_, i) => ['astronomy:' + i, 1]))};
  for (const width of [1200, 390]) {
    p = await open('#map', '2026-12-21T12:00:00', {width, save: full});
    ok((await card(p, 'astronomy').innerText()).includes('100/100') && await badgeFits(card(p, 'astronomy')), 'daily: the 100/100 badge fits inside its card at ' + width + 'px');
    if (shots) await card(p, 'astronomy').screenshot({path: shots + '/badge-' + width + '.png'});
    await p.context().close();
  }

  // clock before the start, legacy save
  p = await open('#map', '2026-12-01T12:00:00', {save: {best: {astronomy: 5}, spells: {}}});
  ok(await p.locator('#tQuests').textContent() === '0' && (await card(p, 'astronomy').innerText()).includes('0/100')
    && !(await card(p, 'astronomy').innerText()).includes('Done today'), 'daily: legacy best is ignored');
  ok((await p.locator('.tally').innerText()).includes('of 100 spells') && await p.locator('#tWords').textContent() === '100', 'daily: tallies count the free sample, 100 words');
  await go(p, 'q-astronomy');
  ok((await head(p)).includes('Day 1 of 20'), 'daily: clock before start is Day 1');
  const links = await p.locator('#qSrc a').evaluateAll(a => a.map(x => [x.textContent, x.getAttribute('href')]));
  ok((await p.locator('#qSrc').innerText()).startsWith('Sources') && same(links, astro.src.map(x => [x.title, x.url])), 'daily: Sources links from the quest');

  // subject picker on the lists
  for (const [view, list] of [['words', '#wordLists'], ['spellbook', '#spellList']]) {
    await go(p, view);
    const pick = p.locator('#v-' + view + ' select#subjectPick');
    ok(await pick.count() === 1 && await p.locator('#subjectPick').count() === 1, 'daily: ' + view + ' has the subject picker');
    ok(same(await pick.locator('option').evaluateAll(o => o.map(x => x.value)), ['astronomy']), 'daily: ' + view + ' picker lists only Astronomy');
    ok(await p.locator(list + ' dt').count() === 100, 'daily: ' + view + ' shows the picked subject only');
  }
  ok((await p.locator('#spellList').innerText()).includes('Hidden spell'), 'daily: unearned spells stay hidden');
  const rows = await p.evaluate(() => { let r; dispatchEvent(new CustomEvent('claude:export', {detail: {setRows: (_, x) => { r = x; }}})); return r; });
  ok(rows && rows.length === 100 && rows.every(r => r['Side quest'] === astro.name && r.Answer && r.Spell), 'daily: export has the Astronomy words only');
  await p.context().close();

  // answers are escaped wherever they are printed
  const tmp = path.join(os.tmpdir(), 'bwq-escape-' + process.pid + '.html');
  const evil = '<i id="evil">&amp;</i>';
  try {
  const from = html.indexOf("{id:'astronomy'");
  fs.writeFileSync(tmp, html.slice(0, from) + html.slice(from).replace("'" + astro.w[0][3].replace(/’/g, '\\u2019') + "'", () => "'" + evil + "'"));
  p = await open('#q-astronomy', '2026-12-21T12:00:00', {url: 'file://' + tmp});
  await p.click('#begin');
  ok(await p.locator('.opts button[data-o="0"] span').textContent() === evil, 'daily: answer button shows the answer as text');
  await p.click('.opts button[data-o="1"]');
  ok((await p.locator('#fb').textContent()).includes(evil), 'daily: fumble line shows the answer as text');
  await p.click('#nxt');
  for (let n = 1; n < 5; n++) { await p.click('.opts button[data-o="1"]'); await p.click('#nxt'); }
  ok((await p.locator('.res').textContent()).includes(evil) && await p.locator('#evil').count() === 0, 'daily: results show the answer as text');
  await p.context().close();
  } finally { fs.rmSync(tmp, {force: true}); }

  // phone: the longest choices wrap, nothing scrolls sideways
  const size = set => DW.today(astro, set).reduce((n, x) => n + x.answers.join('').length, 0);
  const long = [...Array(20).keys()].sort((x, y) => size(y) - size(x))[0];
  p = await open('#q-astronomy', '2026-12-21T12:00:00', {width: 390});
  await p.clock.setFixedTime(new Date(Date.UTC(2026, 11, 21 + long, 17)));
  await go(p, 'map'); ok(await wide(p) <= 390, 'daily: phone map does not scroll sideways');
  await go(p, 'q-astronomy');
  let max = await wide(p);
  await playAll(p, DW.today(astro, long), 1, async () => { max = Math.max(max, await wide(p)); });
  ok(max <= 390 && await wide(p) <= 390, 'daily: phone quest with long answers does not scroll sideways');
  if (shots) await p.screenshot({path: shots + '/daily-phone-results.png', fullPage: true});
  for (const view of ['words', 'spellbook']) {
    await go(p, view); await p.selectOption('#subjectPick', 'astronomy');
    ok(await wide(p) <= 390, 'daily: phone ' + view + ' does not scroll sideways');
    if (shots) await p.screenshot({path: shots + '/daily-phone-' + view + '.png'});
  }
  await go(p, 'map');
  ok(await badgeFits(card(p, 'astronomy')), 'daily: the /100 badge fits inside its card');
  await go(p, 'q-astronomy'); await p.click('#again'); await p.click('#begin');
  for (let n = 0; n < 2; n++) { await p.click('.opts button[data-o="0"]'); await p.click('#nxt'); }
  await p.click('.opts button[data-o="1"]');
  ok(!(await p.locator('#fb p').textContent()).includes('..'), 'daily: a meaning answer does not end in two periods');
  await p.context().close();
  ok(errs.length === 0, 'daily: no page errors ' + errs.join(' | '));
}
// Side Quests: Legal panel from the footer and #legal, and the hero's free-sample wording.
async function legal(b) {
  const L = require('./legal.testkit.js');
  const file = 'file://' + root + '/side-quests/index.html', html = fs.readFileSync(root + '/side-quests/index.html', 'utf8');
  const errs = [];
  const open = async (hash, save) => {
    const p = await b.newPage({viewport: {width: 390, height: 844}});
    p.on('pageerror', e => errs.push(e.message));
    if (save) await p.addInitScript(s => localStorage.setItem('bwq-side-quests', s), JSON.stringify(save));
    await p.goto(file + hash); await p.waitForTimeout(300);
    return p;
  };
  const on = p => p.locator('section.view.on').getAttribute('id');
  ok((html.match(/id="legal-panel"/g) || []).length === 1 && html.includes('<!-- legal:start -->') && html.includes('<!-- legal:end -->'), 'legal: one panel spliced between legal markers');
  // footer, from the vocabulary list
  let p = await open('#words');
  ok(await p.locator('footer a[href="#legal"]').count() === 1, 'legal: footer links to Legal');
  await p.click('footer a[href="#legal"]'); await p.waitForTimeout(200);
  await L.open(p, ok, 'legal footer');
  if (shots) await p.screenshot({path: shots + '/legal-side-quests.png'});
  await L.close(p, ok, 'legal footer', 'Close', 'footer a[href="#legal"]');
  ok(await p.evaluate(() => location.hash) === '#words' && await on(p) === 'v-words', 'legal footer: Close goes back to the vocabulary list');
  await p.close();
  // mid-quest: opening and closing Legal keeps the question where it was
  p = await open('#q-astronomy');
  await p.click('#begin'); await p.click('.opts button[data-o="0"]'); await p.waitForTimeout(300);
  const before = await p.locator('#qPanel').innerHTML();
  await p.evaluate(() => { location.hash = 'legal'; }); await p.waitForTimeout(200);
  ok((await L.shown(p)).on && await on(p) === 'v-quest', 'legal quest: #legal opens over the quest');
  await L.close(p, ok, 'legal quest', 'Escape');
  ok(await p.evaluate(() => location.hash) === '#q-astronomy' && await p.locator('#qPanel').innerHTML() === before, 'legal quest: the quest is where the player left it');
  await p.close();
  // #legal on load: over the map, Close shows the map
  p = await open('#legal');
  await L.open(p, ok, 'legal load');
  await L.close(p, ok, 'legal load', 'Close');
  ok(await on(p) === 'v-map' && await p.evaluate(() => location.hash) !== '#legal', 'legal load: Close shows the quest map');
  await p.close();
  // hero: free sample link first, Join Word Smash+ last; "1 quest cleared"
  p = await open('#map', {best: {'astronomy:0': 5}, spells: {}, done: {}});
  const lead = p.locator('#v-map .hero .lead');
  ok(await lead.locator('a[href="#q-astronomy"]').count() === 1 && (await lead.locator('a[href="#q-astronomy"]').innerText()).includes('Astronomy is free'), 'hero: "Astronomy is free" links to the Astronomy quest');
  ok((await lead.innerText()).trim().endsWith('Join Word Smash+ to play all 39 subjects.'), 'hero: Join Word Smash+ comes last');
  ok((await p.locator('.tally div').first().innerText()).replace(/\s+/g, ' ').trim() === '1 quest cleared', 'hero: "1 quest cleared", not "1 quests"');
  await p.close();
  p = await open('#map');
  ok((await p.locator('.tally div').first().innerText()).replace(/\s+/g, ' ').trim() === '0 quests cleared', 'hero: "0 quests cleared"');
  await p.close();
  ok(errs.length === 0, 'legal: no page errors ' + errs.join(' | '));
}
(async () => {
  const b = await chromium.launch();
  await run(b, 'side-quests', 'file://' + root + '/side-quests/index.html#q-astronomy', () => {},
    {stage: '#qStage', begin: '#begin', opt: '.opts button', next: '#nxt', again: '#again'});
  await run(b, 'word-smash-plus', 'file://' + root + '/word-smash-plus/index.html#sq-geology', () => {
    localStorage.setItem('bwq-age', '"ok"');
    const d = new Date(), s = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    localStorage.setItem('bwq-plus', JSON.stringify({member: true, since: s, skip: 0, owned: [{id: 'geology', month: 1}]}));
  }, {stage: '#sqStage', begin: '#sqBegin', opt: '.sq-opts button', next: '#sqNext', again: '#sqAgain'});
  await daily(b);
  await teaser(b);
  await legal(b);
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
