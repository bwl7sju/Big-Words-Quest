// Run: node shared/magic.check.js   Checks wand stars, star pentagon and shooting star on both pages.
const {chromium} = require('playwright');
const path = require('path');
const root = path.resolve(__dirname, '..');
const shots = process.env.SHOTS || '';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
async function run(b, name, url, prep, sel) {
  const p = await b.newPage({viewport: {width: 1200, height: 900}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(prep);
  await p.goto(url); await p.waitForTimeout(700);
  const stage = sel.stage;
  ok(await p.locator(stage + ' .mg-penta .mg-slot').count() === 5, name + ': star shape has 5 star slots');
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
(async () => {
  const b = await chromium.launch();
  await run(b, 'side-quests', 'file://' + root + '/side-quests/index.html#q-geology', () => {},
    {stage: '#qStage', begin: '#begin', opt: '.opts button', next: '#nxt', again: '#again'});
  await run(b, 'word-smash-plus', 'file://' + root + '/word-smash-plus/index.html#sq-geology', () => {
    localStorage.setItem('bwq-age', '"ok"');
    const d = new Date(), s = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    localStorage.setItem('bwq-plus', JSON.stringify({member: true, since: s, skip: 0, owned: [{id: 'geology', month: 1}]}));
  }, {stage: '#sqStage', begin: '#sqBegin', opt: '.sq-opts button', next: '#sqNext', again: '#sqAgain'});
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
