// Checks for the Legal panel (shared/legal.html), shared by shared/magic.check.js and word-smash-plus/tests/plus.check.js.
// shown(p) describes the panel as the player sees it right now; open(p, ok, name) checks it is open and correct.
// words that would promise something we have not built
const BANNED = ['Big Words+', 'unlimited', 'archive', 'streak freeze', 'hints', 'referral', 'test-prep'];
const shown = p => p.evaluate(() => {
  const el = document.getElementById('legal-panel');
  if (!el) return {exists: false};
  const b = el.getBoundingClientRect(), on = !el.hidden && getComputedStyle(el).display !== 'none' && b.width > 0;
  const top = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
  const label = document.getElementById(el.getAttribute('aria-labelledby') || '');
  const inside = [...el.querySelectorAll('*')].every(x => { const r = x.getBoundingClientRect(); return !r.width || (r.left >= -1 && r.right <= innerWidth + 1); });
  return {
    exists: true, on, onTop: !!top && el.contains(top), focus: el.contains(document.activeElement),
    dialog: el.getAttribute('role') === 'dialog' && el.getAttribute('aria-modal') === 'true' && !!label,
    h2: [...el.querySelectorAll('h2')].map(h => h.textContent.trim()), text: el.innerText,
    fits: document.documentElement.scrollWidth <= innerWidth && el.scrollWidth <= el.clientWidth + 1 && inside,
    count: document.querySelectorAll('#legal-panel').length, hash: location.hash,
  };
});
async function open(p, ok, name) {
  const s = await shown(p);
  ok(s.exists && s.count === 1 && s.on, name + ': Legal panel opens');
  if (!s.on) return s;
  ok(s.dialog, name + ': panel is a labelled modal dialog');
  ok(s.onTop, name + ': panel is on top of everything');
  ok(s.focus, name + ': focus moves into the panel');
  ok(s.h2.includes('Terms of Service') && s.h2.includes('Privacy Policy'), name + ': headings Terms of Service and Privacy Policy');
  const need = ['Effective December 22, 2026', 'bigwordsquest@gmail.com', 'Big Words Quest', 'United States', '$29.99', '$4.99', '7-day', 'Astronomy', 'under 13', 'localStorage', 'Google Fonts', 'Wikipedia', 'CC BY-SA', 'Root Hunt best score', 'words and definitions you make', 'takes effect right away', 'standalone Side Quests page doesn’t ask anyone’s age', 'free for players 13 and older in Word Smash', 'your puzzle answers for each day you play', 'word parts mastered and accuracy', 'no new monthly subjects arrive'];
  const missing = need.filter(x => !s.text.includes(x));
  ok(!missing.length, name + ': text names the facts ' + missing.join(' | '));
  const banned = BANNED.filter(x => s.text.toLowerCase().includes(x.toLowerCase()));
  ok(!banned.length, name + ': text promises nothing unbuilt ' + banned.join(' | '));
  ok(s.fits, name + ': panel fits the screen with no sideways scroll');
  return s;
}
// Close with the Close button or Escape; checks the panel is gone and focus went back to `back` (a selector).
async function close(p, ok, name, how, back) {
  if (how === 'Escape') await p.keyboard.press('Escape'); else await p.click('#legal-panel .lg-close');
  await p.waitForTimeout(200);
  const s = await shown(p);
  ok(!s.on, name + ': ' + how + ' closes the panel');
  if (back) ok(await p.evaluate(sel => document.activeElement === document.querySelector(sel), back), name + ': focus returns to ' + back);
  return s;
}
module.exports = {BANNED, shown, open, close};
