# Word Smash+ plans and Legal page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** Free Word Smash + paid Word Smash+ (yearly all subjects after a 5-subject trial, monthly one random subject a month, cancel keeps unlocked subjects), a free Astronomy sample, and a combined Legal panel.

**Architecture:** Single-file pages. Word Smash+ is built by `word-smash-plus/build.py` from `word-smash-base.html` + `sq-module.html`; the standalone page is `side-quests/index.html`; `tools/build-quests.py` rebuilds both. Shared code lives in `shared/` and is spliced in by the build scripts.

**Tech Stack:** HTML/CSS/vanilla JS, localStorage, Python build scripts, Node + Playwright checks.

**Spec:** docs/superpowers/specs/2026-12-22-word-smash-plus-plans-design.md

## Global Constraints
- App title "Big Words Quest: Word Smash"; paid tier "Word Smash+"; the string "Big Words+" appears nowhere in built pages.
- Yearly "$29.99 / year", 7-day free trial with 5 player-picked subjects, then all 39; monthly "$4.99 / month", one random new subject per month (first on joining); monthly→yearly unlocks all at once.
- Cancel keeps unlocked subjects playable forever; cancelling during the trial keeps none of the trial subjects.
- Astronomy (`astronomy`) is free for everyone on both pages; all other subjects locked for non-members.
- Ad space hidden for Word Smash+ members (and kids mode).
- Membership state key `bwq-plus`; progress key `bwq-side-quests` unchanged; old saves (`{member:true,since,owned,skip}`) load as monthly members without errors.
- Legal panel `#legal`, one source `shared/legal.html`, effective December 22, 2026, operator "Big Words Quest", contact bigwordsquest@gmail.com, United States law; reachable from every footer, the birthday question and the kids view, and shown above the birthday overlay.
- Payments remain a demo ("Preview only. No charge is made.").
- Never hand-edit generated blocks or `word-smash-plus/index.html`; rebuild with `python3 tools/build-quests.py`.
- Keep green: `node tools/check-quests.js --partial`, `node shared/daily-words.check.js`, `node shared/magic.check.js`, `node word-smash-plus/tests/plus.check.js`; 390px phone width with no sideways scroll.

## Review Focus
- Old membership saves from before this change: load as monthly, keep owned subjects.
- Trial ends by date while the page is closed: next visit shows all 39 unlocked.
- Rejoining after cancelling: kept subjects stay, plan rules add on top, no duplicates.
- Legal panel opened from the birthday question before an age is chosen, and from kids mode.
- Deep link `#sq-<id>` to a locked subject redirects to the hub; `#sq-astronomy` works for free players.

---

### Task 1: Word Smash+ membership plans

**Files:** Modify `word-smash-plus/sq-module.html`, `word-smash-plus/word-smash-base.html`, `word-smash-plus/build.py`, `index.html` (home text "Word Smash"); Test `word-smash-plus/tests/plus.check.js`.

**State shape (`bwq-plus`):** `{member:bool, plan:'year'|'month', since:'YYYY-MM-DD', trialEnds:'YYYY-MM-DD'|null, picks:[ids], owned:[{id,month}], skip:int, kept:[ids]}`. `kept` survives cancelling. Unlocked = astronomy ∪ kept ∪ (member: year & trial over → all; year in trial → picks; month → owned).

- [ ] Step 1: failing checks in plus.check.js: no "Big Words+" in page; title "Big Words Quest: Word Smash"; free player can open `#sq-astronomy`, other cards locked; monthly join → 1 random owned, skip → 2; yearly join → pick-5 screen, choosing 5 unlocks exactly those 5 + astronomy; demo "End trial" (or clock past trialEnds) → all 39; monthly→yearly button → all 39; cancel after trial → all 39 stay playable and no new ones; cancel during trial → only astronomy; old save `{member:true,since,owned:[geology],skip:0}` → monthly with geology; ad elements hidden for members, visible for free.
- [ ] Step 2: run, see them fail.
- [ ] Step 3: implement plans page (two plan buttons, pick-5 screen, demo controls: skip month, end trial, switch to yearly, cancel), hub/card lock text ("Word Smash+ only", "Arrives in a future month", "Trial: pick 5"), route guard using the unlock rule, rename strings in base/module/build.py/home, hide ads for members.
- [ ] Step 4: rebuild, all checks green, 390px check.
- [ ] Step 5: commit.

### Task 2: Side Quests page becomes a free teaser

**Files:** Modify `side-quests/index.html` (outside generated blocks); Test `shared/magic.check.js`.

- [ ] Step 1: failing checks: Astronomy plays; other 38 cards locked with a "Join Word Smash+" link to `../word-smash-plus/#plus`; Vocabulary/Spellbook picker lists only Astronomy (locked subjects' words not shown); no "Big Words+"; page text describes the free sample.
- [ ] Step 2–5: implement, rebuild, green, commit.

### Task 3: Legal panel

**Files:** Create `shared/legal.html` (text + panel CSS/markup), splice into both pages via `tools/build-quests.py` / `word-smash-plus/build.py` between `<!-- legal:start -->`/`<!-- legal:end -->`; links in Word Smash footer, kids view, birthday gate, Side Quests footer, home page; Test in both check files.

- [ ] Step 1: failing checks: `#legal` link in each place opens a panel above the birthday overlay with headings "Terms of Service" and "Privacy Policy", "Effective December 22, 2026", contact email, Close returns to the previous screen; works in kids mode; panel fits 390px.
- [ ] Step 2: run, see fail.
- [ ] Step 3: write the text per the spec's Legal section (plain language, accurate to Tasks 1–2 behavior); implement panel and links.
- [ ] Step 4–5: rebuild, green, commit.
