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
// Membership plans: free, yearly (5-subject trial), monthly, cancel, old saves, ads.
async function plans(b) {
  const errs = [];
  const open = async (hash, {time = '2026-12-22T12:00:00', save, width = 1200, age = 'ok'} = {}) => {
    const ctx = await b.newContext({viewport: {width, height: 844}});
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date(time));
    // seeded before load (a write just before reload() can be lost on file://)
    await p.addInitScript(([a, m]) => {
      if (localStorage.getItem('bwq-age')) return;
      localStorage.setItem('bwq-age', a); if (m) localStorage.setItem('bwq-plus', m);
    }, [JSON.stringify(age), typeof save === 'string' ? save : save ? JSON.stringify(save) : null]);
    await p.goto(URL + hash); await p.waitForTimeout(250);
    return p;
  };
  const go = async (p, hash) => { await p.evaluate(h => { location.hash = h; }, hash); await p.waitForTimeout(150); };
  const state = p => p.evaluate(() => JSON.parse(localStorage.getItem('bwq-plus')));
  const openIds = async p => { await go(p, 'home'); await go(p, 'side-quests'); return (await p.locator('#sqGroups a.sq-card:not(.locked)').evaluateAll(a => a.map(x => x.getAttribute('href').slice(4)))).sort(); };
  const locks = p => p.locator('.sq-card.locked .sq-lock').allInnerTexts();
  const hub = p => p.locator('#v-side-quests .sq-hero').innerText();
  const shownAds = p => p.evaluate(() => [...document.querySelectorAll('.ad')].filter(e => getComputedStyle(e).display !== 'none').length);
  const wide = p => p.evaluate(() => document.documentElement.scrollWidth);
  const pick = async (p, ids) => { for (const id of ids) await p.click('#sqPick button[data-id="' + id + '"]'); };
  const five = ['geology', 'chemistry', 'cities', 'finance', 'birds'];
  const same = (a, c) => JSON.stringify([...a].sort()) === JSON.stringify([...c].sort());

  // free player
  let p = await open('#home');
  ok(await p.title() === 'Big Words Quest: Word Smash', 'title is Big Words Quest: Word Smash');
  ok(!(await p.content()).includes('Big Words+'), 'no "Big Words+" anywhere');
  ok((await p.locator('.logo b').innerText()).trim() === 'Word Smash', 'logo says Word Smash');
  const ads = await p.locator('.ad').count();
  ok(ads === 2 && await shownAds(p) === 2, 'free player sees ad space');
  ok(same(await openIds(p), ['astronomy']) && await p.locator('.sq-card.locked').count() === 38, 'free: only Astronomy open, 38 locked');
  ok((await locks(p)).every(t => t.trim() === 'Word Smash+ only'), 'free: locked cards say Word Smash+ only');
  ok((await hub(p)).includes('Astronomy is free'), 'free: hub says Astronomy is free');
  await go(p, 'sq-astronomy');
  ok(await p.evaluate(() => location.hash) === '#sq-astronomy' && await p.locator('#sqBegin').count() === 1, 'free player can open #sq-astronomy');
  await go(p, 'sq-geology');
  ok(await p.evaluate(() => location.hash) === '#side-quests', 'locked quest redirects to hub');
  await go(p, 'plus');
  ok(await p.locator('#sqJoinYear').count() === 1 && await p.locator('#sqJoinMonth').count() === 1, 'two plan buttons');
  ok((await p.locator('#v-plus').innerText()).includes('Preview only. No charge is made.'), 'demo is labelled');
  if (shots) await p.screenshot({path: shots + '/plus-free.png', fullPage: true});

  // monthly
  await p.click('#sqJoinMonth'); await p.waitForTimeout(150);
  let m = await state(p);
  ok(m.plan === 'month' && m.owned.length === 1 && m.owned[0].month === 1 && m.owned[0].id !== 'astronomy' && m.trialEnds === null, 'monthly join gives 1 random subject');
  ok(await shownAds(p) === 0, 'member sees no ad space');
  await p.click('#sqSkip');
  m = await state(p);
  ok(m.owned.length === 2 && new Set(m.owned.map(o => o.id)).size === 2, 'skip month gives a second subject');
  ok((await openIds(p)).length === 3 && (await locks(p)).every(t => t.trim() === 'Arrives in a future month'), 'monthly: owned plus Astronomy open, others arrive later');
  ok((await hub(p)).includes('3 of 39'), 'monthly: hub counts 3 of 39');
  await go(p, 'plus'); await p.click('#sqEnd'); await p.waitForTimeout(150);
  const kept2 = m.owned.map(o => o.id);
  m = await state(p);
  ok(m.member === false && same(m.kept, kept2), 'monthly cancel keeps unlocked subjects');
  ok(await shownAds(p) === 2, 'ads return after cancelling');
  ok(same(await openIds(p), [...kept2, 'astronomy']) && (await hub(p)).includes('keep'), 'cancelled: kept subjects stay playable and hub says so');
  await go(p, 'sq-' + kept2[0]);
  ok(await p.locator('#sqBegin').count() === 1, 'cancelled: kept subject deep link opens');
  await go(p, 'plus'); await p.click('#sqJoinMonth'); await p.waitForTimeout(150);
  m = await state(p);
  ok(m.owned.length === 1 && !kept2.includes(m.owned[0].id) && same(m.kept, kept2) && (await openIds(p)).length === 4, 'rejoin monthly adds a new subject on top of kept, no duplicates');
  for (let i = 0; i < 45; i++) { await go(p, 'plus'); if (await p.locator('#sqSkip').isDisabled()) break; await p.click('#sqSkip'); }
  m = await state(p);
  ok(new Set([...m.kept, ...m.owned.map(o => o.id)]).size === 38 && m.kept.length + m.owned.length === 38 && await p.locator('#sqSkip').isDisabled(), 'skipping collects all, then skip is disabled');
  await p.context().close();

  // monthly -> yearly
  p = await open('#plus');
  await p.click('#sqJoinMonth'); await p.click('#sqYear'); await p.waitForTimeout(150);
  m = await state(p);
  ok(m.plan === 'year' && m.trialEnds === null && (await openIds(p)).length === 39, 'monthly to yearly unlocks all 39 at once');
  await go(p, 'plus'); await p.click('#sqEnd'); await p.waitForTimeout(150);
  ok((await openIds(p)).length === 39, 'yearly cancel keeps all 39');
  // rejoining with everything kept: nothing to pick or add
  await go(p, 'plus'); await p.click('#sqJoinMonth'); await p.waitForTimeout(150);
  ok((await state(p)).owned.length === 0 && await p.locator('#sqEnd').count() === 1, 'rejoin monthly with all kept works');
  await p.click('#sqEnd'); await p.click('#sqJoinYear'); await p.waitForTimeout(150);
  ok(await p.locator('#sqPick').count() === 0 && (await openIds(p)).length === 39, 'rejoin yearly with all kept skips picking');
  await p.context().close();

  // yearly trial
  p = await open('#plus', {width: 390});
  await p.click('#sqJoinYear'); await p.waitForTimeout(150);
  m = await state(p);
  ok(m.plan === 'year' && m.since === '2026-12-22' && m.trialEnds === '2026-12-29' && m.picks.length === 0, 'yearly join starts a 7-day trial');
  ok(await p.locator('#sqPick button[data-id]').count() === 38 && await p.locator('#sqPick button[data-id="astronomy"]').count() === 0, 'pick-5 screen lists the 38 non-free subjects');
  ok(await p.locator('#sqPick h3').count() === 12, 'pick-5 screen is grouped');
  ok(await wide(p) <= 390, 'pick-5 screen: no sideways scroll on phone');
  await go(p, 'side-quests');
  ok((await locks(p)).every(t => t.trim() === 'Trial: pick 5') && (await openIds(p)).length === 1, 'before picking: only Astronomy, cards say Trial: pick 5');
  await go(p, 'plus'); await pick(p, five.slice(0, 4));
  ok(await p.locator('#sqPickGo').isDisabled(), 'confirm disabled at 4');
  await pick(p, five.slice(4));
  ok(await p.locator('#sqPickGo').isEnabled() && await p.locator('#sqPick button[data-id="insects"]').isDisabled(), 'confirm enabled at 5, a sixth cannot be added');
  await pick(p, ['birds']);
  ok(await p.locator('#sqPickGo').isDisabled() && await p.locator('#sqPick button[data-id="insects"]').isEnabled(), 'unpicking frees a slot');
  await pick(p, ['birds']);
  if (shots) await p.screenshot({path: shots + '/pick5.png'});
  await p.click('#sqPickGo'); await p.waitForTimeout(150);
  ok(await wide(p) <= 390, 'trial plans page: no sideways scroll on phone');
  ok(same(await openIds(p), [...five, 'astronomy']), 'trial: exactly the 5 picks plus Astronomy');
  ok((await hub(p)).includes('December 29, 2026'), 'trial: hub shows the end date');
  await go(p, 'sq-insects');
  ok(await p.evaluate(() => location.hash) === '#side-quests', 'trial: unpicked subject stays locked');
  // cancel during trial
  await go(p, 'plus'); await p.click('#sqEnd'); await p.waitForTimeout(150);
  ok(same(await openIds(p), ['astronomy']) && (await state(p)).kept.length === 0, 'cancel during trial keeps only Astronomy');
  // end trial (demo), then cancel
  await go(p, 'plus'); await p.click('#sqJoinYear'); await pick(p, five); await p.click('#sqPickGo');
  await p.click('#sqEndTrial'); await p.waitForTimeout(150);
  ok((await state(p)).trialEnds === null && (await openIds(p)).length === 39, 'demo End trial unlocks all 39');
  ok((await hub(p)).includes('All 39'), 'yearly: hub says all 39');
  await go(p, 'plus');
  ok(await wide(p) <= 390, 'yearly plans page: no sideways scroll on phone');
  await p.click('#sqEnd'); await p.waitForTimeout(150);
  ok((await openIds(p)).length === 39 && (await state(p)).kept.length === 38 && (await state(p)).member === false, 'cancel after trial keeps all 39');
  await p.context().close();

  // trial ends by date while the page is closed
  const trial = {member: true, plan: 'year', since: '2026-12-01', trialEnds: '2026-12-08', picks: five, owned: [], skip: 0, kept: []};
  p = await open('#side-quests', {time: '2026-12-07T23:00:00', save: trial});
  ok((await openIds(p)).length === 6, 'day 7: still in trial');
  await p.context().close();
  p = await open('#side-quests', {time: '2026-12-08T09:00:00', save: trial});
  ok((await openIds(p)).length === 39 && (await state(p)).trialEnds === null, 'on the trialEnds date the next load has all 39');
  await p.context().close();
  p = await open('#sq-insects', {save: trial});
  ok(await p.locator('#sqBegin').count() === 1, 'expired trial: deep link to any subject opens');
  await p.context().close();

  // old saves
  p = await open('#side-quests', {save: {member: true, since: '2026-12-01', owned: [{id: 'geology', month: 1}], skip: 0}});
  ok(same(await openIds(p), ['astronomy', 'geology']), 'old save loads as a member with Geology');
  m = await state(p);
  ok(m.plan === 'month' && m.trialEnds === null && Array.isArray(m.kept) && Array.isArray(m.picks), 'old save becomes monthly');
  await p.context().close();
  p = await open('#side-quests', {save: {member: true, since: '2026-12-01', skip: 0, owned: [{id: 'prefix', month: 1}, {id: 'geology', month: 2}]}});
  ok(same(await openIds(p), ['astronomy', 'geology']), 'old Prefixes quest dropped, member keeps Geology');
  ok(!(await p.locator('.sq-grp h2').allTextContents()).includes('Word parts'), 'no Word parts group');
  await p.context().close();
  p = await open('#side-quests', {save: {member: true, plan: 'year', since: 5, kept: 'x'}});
  ok((await openIds(p)).length === 1, 'corrupt membership data treated as free');
  await p.context().close();
  p = await open('#side-quests', {save: '{broken'});
  ok((await openIds(p)).length === 1, 'unreadable membership data treated as free');
  await p.context().close();

  // unbuilt perks are not promised anywhere (quest trivia text is not a promise)
  const L = require('../../shared/legal.testkit.js');
  const page = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8').replace(/const QUESTS=\[.*?\n\];/s, '').toLowerCase();
  const promised = [...L.BANNED || [], 'detailed stats'].filter(x => page.includes(x.toLowerCase()));
  ok(L.BANNED && !promised.length, 'perks: nothing unbuilt is promised in the page ' + promised.join(' | '));
  p = await open('#home');
  ok((await p.locator('#v-home a.mode[href="#plus"]').textContent()).includes('No ads and all Side Quests.'), 'perks: home card names ads and Side Quests');
  await go(p, 'plus');
  const perks = await p.locator('#v-plus .perks li').allTextContents();
  ok(perks.length === 3 && perks[0] === 'No ads anywhere' && perks[1].startsWith('Side Quests:') && perks[2] === 'More member features over time', 'perks: plans page lists only built perks ' + perks.join(' | '));

  // locked cards: free players can follow them to the plans, members' future cards are not links
  await go(p, 'side-quests');
  ok(await p.locator('a.sq-card.locked[href="#plus"]').count() === 38, 'free: locked cards link to the plans');
  if (await p.locator('a.sq-card.locked').count()) await p.click('a.sq-card.locked >> nth=0'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => location.hash) === '#plus' && await p.locator('#v-plus').isVisible(), 'free: a locked card opens Word Smash+');
  await go(p, 'plus'); await p.click('#sqJoinMonth'); await go(p, 'side-quests');
  ok(await p.locator('.sq-card.locked').count() === 37 && await p.locator('a.sq-card.locked').count() === 0, 'member: future cards are not links');
  await p.context().close();

  // damaged saves: month, dates and duplicates
  const evil = '<img id="pwn" src="x" onerror="window.pwn=1">';
  p = await open('#plus', {save: {member: true, plan: 'month', since: '2026-12-01', skip: 0, owned: [{id: 'geology', month: evil}, {id: 'birds', month: -3}]}});
  const safe = async () => await p.locator('#pwn').count() === 0 && await p.evaluate(() => window.pwn) === undefined;
  ok(await safe() && (await p.locator('.sq-got').innerText()).includes('Month 1') && (await p.locator('.sq-got').innerText()).includes('Month 2'), 'save: a bad month is renumbered on the plans page');
  await go(p, 'side-quests');
  ok(await safe() && /Month\s+1/.test(await p.locator('a.sq-card[href="#sq-geology"]').innerText()), 'save: a bad month is renumbered on the hub');
  await p.context().close();
  p = await open('#side-quests', {save: {member: true, plan: 'month', since: 'soon', skip: 0, owned: [{id: 'geology', month: 1}], kept: ['birds']}});
  ok(same(await openIds(p), ['astronomy', 'birds']), 'save: an invalid since means a free player, kept stays');
  await p.context().close();
  p = await open('#side-quests', {save: {member: true, plan: 'year', since: '2026-12-01', trialEnds: 'zzz', picks: five, owned: []}});
  ok((await openIds(p)).length === 39 && (await state(p)).trialEnds === null, 'save: an invalid trialEnds becomes null');
  await p.context().close();
  p = await open('#plus', {save: {member: true, plan: 'month', since: '2026-12-01', skip: 0, owned: [{id: 'geology', month: 1}, {id: 'geology', month: 2}]}});
  ok((await state(p)).owned.length === 1 && await p.locator('.sq-got li').count() === 1, 'save: duplicate owned subjects are dropped');
  await p.context().close();

  // monthly drops follow the calendar
  p = await open('#plus', {time: '2026-10-22T12:00:00'});
  await p.click('#sqJoinMonth');
  await p.clock.setFixedTime(new Date('2026-12-22T12:00:00')); await go(p, 'side-quests');
  ok((await state(p)).owned.length === 3, 'calendar: joined Oct 22, opened Dec 22 owns 3');
  await p.context().close();
  p = await open('#plus', {time: '2027-01-31T12:00:00'});
  await p.click('#sqJoinMonth');
  await p.clock.setFixedTime(new Date('2027-02-27T12:00:00')); await go(p, 'side-quests');
  ok((await state(p)).owned.length === 1, 'calendar: joined Jan 31, Feb 27 owns 1');
  await p.clock.setFixedTime(new Date('2027-02-28T12:00:00')); await go(p, 'home'); await go(p, 'side-quests');
  ok((await state(p)).owned.length === 2, 'calendar: joined Jan 31, Feb 28 owns 2');
  await p.context().close();

  // yearly rejoin with some subjects already kept
  const mine = ['insects', 'geology'];
  p = await open('#plus', {save: {member: false, kept: mine}});
  await p.click('#sqJoinYear'); await p.waitForTimeout(150);
  ok(await p.locator('#sqPick button[data-id="insects"]').isDisabled() && await p.locator('#sqPick button[data-id="geology"]').isDisabled(), 'rejoin yearly: kept subjects cannot be picked again');
  const avail = await p.locator('#sqPick button[data-id]:enabled').evaluateAll(a => a.map(x => x.dataset.id));
  const chosen = avail.slice(0, 5);
  await pick(p, chosen); await p.click('#sqPickGo'); await p.waitForTimeout(150);
  ok(same(await openIds(p), [...chosen, ...mine, 'astronomy']), 'rejoin yearly: trial opens the 5 picks, Astronomy and kept');
  await go(p, 'plus'); await p.click('#sqEnd'); await p.waitForTimeout(150);
  ok(same(await openIds(p), [...mine, 'astronomy']) && same((await state(p)).kept, mine), 'rejoin yearly: cancel in trial keeps the earlier kept');
  await p.context().close();

  // focus follows the re-rendered Word Smash+ page; pick buttons stay clear of the sticky bar
  p = await open('#plus', {width: 390});
  const onHead = text => p.evaluate(t => { const a = document.activeElement; return a.tagName === 'H2' && a.tabIndex === -1 && !!a.closest('#sqPlus') && a.textContent.includes(t); }, text);
  await p.click('#sqJoinYear');
  ok(await onHead('Pick 5 trial subjects'), 'focus: after Join, on the pick heading');
  await p.locator('#sqPick button[data-id]').first().focus();
  const total = await p.locator('#sqPick button[data-id]').count();
  let covered = [];
  for (let i = 1; i < total; i++) {
    await p.keyboard.press('Tab');
    const hit = await p.evaluate(() => { const a = document.activeElement; return a.getBoundingClientRect().bottom > document.querySelector('.sq-pickbar').getBoundingClientRect().top + 1 ? a.dataset.id : null; });
    if (hit) covered.push(hit);
  }
  ok(!covered.length, 'pick-5 screen: tabbing never leaves a button under the bar ' + covered.join(' '));
  await pick(p, five); await p.click('#sqPickGo');
  ok(await onHead('free trial'), 'focus: after confirming picks, on the trial heading');
  await p.click('#sqEndTrial');
  ok(await onHead('yearly'), 'focus: after End trial, on the membership heading');
  await p.click('#sqEnd');
  ok(await onHead('Membership ended'), 'focus: after Cancel, on the ended heading');
  await p.click('#sqJoinMonth');
  ok(await onHead('monthly'), 'focus: after joining monthly, on the membership heading');
  await p.context().close();
  p = await open('#plus');
  await p.click('#sqJoinYear'); await p.click('#sqEnd');
  ok(await onHead('Membership ended'), 'focus: after cancelling on the pick screen, on the ended heading');
  await p.context().close();

  // kids view: no ads
  p = await open('#home', {age: 'u13'});
  ok(await p.locator('.ad:visible').count() === 0, 'kids view shows no ads');
  await p.context().close();
  ok(errs.length === 0, 'plans: no page errors ' + errs.join(' | '));
}
// Legal panel: from the footer, the birthday question, the kids view, a #legal link and the home page.
async function legal(b) {
  const L = require('../../shared/legal.testkit.js');
  const errs = [];
  const open = async (hash, {age = 'ok', width = 390, url = URL} = {}) => {
    const ctx = await b.newContext({viewport: {width, height: 844}});
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    if (age) await p.addInitScript(a => { if (!localStorage.getItem('bwq-age')) localStorage.setItem('bwq-age', a); }, JSON.stringify(age));
    await p.goto(url + hash); await p.waitForTimeout(300);
    return p;
  };
  const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
  ok((html.match(/id="legal-panel"/g) || []).length === 1 && html.includes('<!-- legal:start -->') && html.includes('<!-- legal:end -->'), 'legal: one panel spliced between legal markers');

  // footer, on a phone, from a game screen
  let p = await open('#play');
  ok(await p.locator('footer a[href="#legal"]').count() === 1, 'legal: footer links to Legal');
  await p.click('footer a[href="#legal"]'); await p.waitForTimeout(200);
  await L.open(p, ok, 'legal footer');
  if (shots) await p.screenshot({path: shots + '/legal-phone.png'});
  await L.close(p, ok, 'legal footer', 'Close', 'footer a[href="#legal"]');
  ok(await p.evaluate(() => location.hash) === '#play' && await p.locator('#v-play').evaluate(e => e.classList.contains('on')), 'legal footer: Close goes back to the game screen');
  // Escape, and opening by changing the hash
  await p.evaluate(() => { location.hash = 'legal'; }); await p.waitForTimeout(200);
  ok((await L.shown(p)).on && await p.locator('#v-play').evaluate(e => e.classList.contains('on')), 'legal: #legal opens the panel over the current screen');
  await L.close(p, ok, 'legal hash', 'Escape');
  ok(await p.evaluate(() => location.hash) === '#play', 'legal hash: Escape goes back to #play');
  await p.context().close();

  // birthday question, before an age is chosen
  p = await open('', {age: null});
  ok(await p.locator('#gate.on').count() === 1, 'legal gate: birthday question shown');
  ok(await p.locator('#gate a[href="#legal"]').count() === 1, 'legal gate: birthday question links to Legal');
  await p.click('#gate a[href="#legal"]'); await p.waitForTimeout(200);
  await L.open(p, ok, 'legal gate');
  if (shots) await p.screenshot({path: shots + '/legal-gate.png'});
  await L.close(p, ok, 'legal gate', 'Escape', '#gate a[href="#legal"]');
  ok(await p.locator('#gate.on').count() === 1 && await p.evaluate(() => localStorage.getItem('bwq-age')) === null, 'legal gate: back at the birthday question, nothing saved');
  await p.context().close();

  // #legal on load, before an age is chosen: shown above the birthday overlay
  p = await open('#legal', {age: null});
  await L.open(p, ok, 'legal gate load');
  await L.close(p, ok, 'legal gate load', 'Close');
  ok(await p.locator('#gate.on').count() === 1, 'legal gate load: Close shows the birthday question');
  await p.context().close();

  // kids view
  p = await open('', {age: 'u13'});
  ok(await p.locator('.kids a[href="#legal"]').isVisible(), 'legal kids: kids view links to Legal');
  await p.click('.kids a[href="#legal"]'); await p.waitForTimeout(200);
  await L.open(p, ok, 'legal kids');
  if (shots) await p.screenshot({path: shots + '/legal-kids.png'});
  await L.close(p, ok, 'legal kids', 'Close', '.kids a[href="#legal"]');
  ok(await p.locator('#kids').isVisible(), 'legal kids: back in the kids view');
  await p.context().close();

  // #legal on load for a player who already answered: panel over Home, Close shows Home
  p = await open('#legal', {width: 1200});
  await L.open(p, ok, 'legal load');
  await L.close(p, ok, 'legal load', 'Close');
  ok(await p.locator('#v-home').evaluate(e => e.classList.contains('on')) && await p.evaluate(() => location.hash) !== '#legal', 'legal load: Close shows Home');
  await p.context().close();

  // home page: has a Legal link and passes #legal through to Word Smash (served over http so the folder URL works)
  const root = path.resolve(__dirname, '..', '..'), home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  ok(home.includes('href="word-smash-plus/#legal"'), 'legal home: home page links to Legal');
  const srv = require('http').createServer((q, r) => {
    let f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
    if (f.endsWith('/')) f += 'index.html';
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, {'content-type': 'text/html'}); r.end(d); } });
  });
  await new Promise(res => srv.listen(0, '127.0.0.1', res));
  p = await open('#legal', {url: 'http://127.0.0.1:' + srv.address().port + '/index.html'});
  await p.waitForTimeout(500);
  ok(p.url().includes('/word-smash-plus/#legal'), 'legal home: #legal goes on to Word Smash');
  await L.open(p, ok, 'legal home');
  await p.context().close(); srv.close();
  ok(errs.length === 0, 'legal: no page errors ' + errs.join(' | '));
}
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 1200, height: 900}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { if (!localStorage.getItem('bwq-age')) localStorage.setItem('bwq-age', '"ok"'); } catch (e) {} });
  await p.goto(URL + '#home'); await p.waitForTimeout(400);
  ok(await p.locator('nav.modes a[href="#side-quests"]').count() === 1, 'nav has Side Quests tab');
  ok(!(await p.content()).toLowerCase().includes('test-prep'), 'no test-prep text anywhere');
  // playing a quest: casting and fumbling
  await p.goto(URL + '#sq-astronomy'); await p.waitForTimeout(300);
  await p.click('#sqBegin'); await p.click('.sq-opts button[data-o="0"]'); await p.waitForTimeout(500);
  if (shots) await p.screenshot({path: shots + '/cast.png'});
  await p.click('#sqNext'); await p.click('.sq-opts button[data-o="1"]'); await p.waitForTimeout(700);
  if (shots) await p.screenshot({path: shots + '/fumble.png'});
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await p.close();
  await plans(b);
  await daily(b);
  await legal(b);
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
