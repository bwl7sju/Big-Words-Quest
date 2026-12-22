# Daily Subject Words Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every Side Quest serves 5 new words a day from a researched 100-word list (39 subjects, 20 days each), on both pages.

**Architecture:** Content lives in `data/quests/<id>.json`. `tools/build-quests.py` turns it into the `QUESTS` constant and injects it, plus the shared daily engine `shared/daily-words.js`, into `side-quests/index.html` between markers; `word-smash-plus/build.py` then copies both into Word Smash+ as today.

**Tech Stack:** Plain HTML/JS, Python 3 build scripts, Node + Playwright checks, Wikipedia API (`https://en.wikipedia.org/w/api.php`) and NLTK WordNet for research.

**Spec:** `docs/superpowers/specs/2026-12-22-daily-subject-words-design.md`

## Global Constraints

- 100 words per subject; 20 sets of 5; set 0 = the existing 5 hand-written trivia words in their current order.
- Sets 1–19: positions 0–1 trivia, positions 2–4 meaning words (43 trivia + 57 meaning per subject).
- Meanings in our own words, ≤ 140 characters, never containing the word itself; no Wikipedia text copied.
- A word appears once in the whole game (case-insensitive, across all 39 files).
- Every new trivia item stores `src`: the exact Wikipedia article title the fact comes from.
- Day count starts 2026-12-21 (local midnight); set = day % 20; clock before start → day 0.
- US spelling; teen/adult level; skip obscure jargon.
- User-facing copy: "Today's 5 words", "Day N of 20", "Sources".

## Data shape (`data/quests/<id>.json`)

```json
{"id":"geology","name":"Geology","grp":"Science","c":"#E0975A","blurb":"Rocks, magma and caves",
 "src":[{"title":"Glossary of geology","url":"https://en.wikipedia.org/wiki/Glossary_of_geology"}],
 "w":[{"word":"Magma","meaning":"...","q":"...","a":["right","wrong","wrong","wrong"],"spell":"Magma Burst!","src":"Lava"},
      {"word":"Isostasy","meaning":"..."}]}
```
Trivia items have `q`,`a`,`spell` (and `src` except set 0); meaning items have only `word`,`meaning`.
In the page, `QUESTS[i].w` entries become `[word,meaning,q,a0,a1,a2,a3,spell]` (trivia) or `[word,meaning]` (meaning); `QUESTS[i].src` is the source list.

## Review Focus

- Midnight passes while a player is mid-quest → they finish the set they started (set fixed when the quest opens).
- Old saved progress with `best[id]` (no day) → page loads, counts still sane.
- Meaning question → its 4 choices are 4 different meanings, the right one exactly once.
- Device clock earlier than 2026-12-21 → Day 1, no error.
- Phone with 4 long meanings as answer buttons → buttons wrap, no sideways scroll.

---

### Task 1: Data files and build step

**Files:** Create `data/quests/*.json` (39, migrated from the current `QUESTS`, 5 words each for now), `tools/build-quests.py`, `tools/check-quests.js`; Modify `side-quests/index.html` (wrap `const QUESTS=…;` in `/*QUESTS:start*/…/*QUESTS:end*/`), `word-smash-plus/build.py` (unchanged logic, still reads QUESTS from the page); Delete `side-quests/tests/quests.check.js` (replaced).

**Interfaces:** Produces `python3 tools/build-quests.py` (rewrites the QUESTS block, then runs `word-smash-plus/build.py`); `node tools/check-quests.js [--partial] [id…]`.

- [ ] Write `tools/check-quests.js`: per file asserts the Data-shape fields; `w.length===100` (with `--partial`, a multiple of 5 and set 0 present); slot rule from Global Constraints; 4 distinct non-empty answers; `src` on trivia in sets 1–19; meaning ≤140 chars and not containing the word; meanings distinct within the subject; spells unique game-wide; words unique game-wide; 39 files; every `grp` in the GROUPS list; `src[].url` starts `https://en.wikipedia.org/wiki/`.
- [ ] Run `node tools/check-quests.js --partial` → FAIL (no data files).
- [ ] Write a one-off migration (scratchpad, not committed) that turns today's `QUESTS` into the 39 JSON files with `src:[]` filled with the subject's main Wikipedia article; write `tools/build-quests.py`.
- [ ] Run build, then `node tools/check-quests.js --partial`, `node shared/magic.check.js`, `node word-smash-plus/tests/plus.check.js` → ALL PASSED; built pages byte-identical in behaviour (QUESTS content unchanged).
- [ ] Commit.

### Task 2: Daily engine

**Files:** Create `shared/daily-words.js`, `shared/daily-words.check.js`; Modify `tools/build-quests.py` (inject between `<!-- daily-words:start -->`/`<!-- daily-words:end -->` in the Side Quests page), `word-smash-plus/build.py` (prepend it to the module JS, like sage-magic).

**Interfaces:** Produces `window.DW` (and `module.exports` under Node):
- `DW.day(date: Date) -> number` days since 2026-12-21 local, min 0.
- `DW.setNo(q, date) -> number` = `day % (q.w.length/5)`.
- `DW.today(q, set: number) -> Array<{i:number, word, meaning, question, answers:string[4], spell}>` — `answers[0]` is right; trivia items copy their fields; meaning items get question `What does “<word>” mean?`, answers = own meaning + 3 other meanings from the same subject chosen by a seeded shuffle of `q.id+':'+set+':'+i`, spell = `<word> ` + one of `['Glow!','Charm!','Sparkle!','Burst!','Beam!']` by `i % 5`.

- [ ] Write `daily-words.check.js` (plain Node): `day(new Date(2026,11,21,0,1))===0`; `day(new Date(2026,11,22,23,59))===1`; `day(new Date(2020,0,1))===0`; `setNo` cycles to 0 at day 20 for a 100-word quest; `today(q,0)` equals the 5 set-0 words; for a sample quest, every meaning question has 4 distinct answers with the right meaning once; calling `today` twice gives identical output.
- [ ] Run → FAIL. Implement. Run → PASS. Commit.

### Task 3: Side Quests page plays the daily set

**Files:** Modify `side-quests/index.html`; Modify `shared/magic.check.js`.

**Interfaces:** Consumes `DW`. Progress: `save.best[id+':'+set]` (0–5); spells key `id+':'+i` (i = 0–99) unchanged; legacy `save.best[id]` ignored.

- [ ] Add to magic.check (side-quests run): quest page shows "Today's 5 words" and "Day N of 20" where N = `setNo+1`; with a 100-word test quest injected via `localStorage`-free URL `#q-geology`, answering uses `today()` output; a mid-quest date change (override `Date` via `page.addInitScript` then `page.clock`) keeps the started set; 4 long answers on a 390px phone → no sideways scroll; legacy save `{best:{geology:5},spells:{}}` loads with no error.
- [ ] Run → FAIL. Implement: quest view uses `DW.today(q, set)` fixed at open; map card shows `<learned>/100` and a "done today" tick; Vocabulary lists and Spellbook get a subject picker (`<select id="subjectPick">`, default first subject); quest page shows "Sources" with links from `q.src`; tallies use `QUESTS.length*100`.
- [ ] Run magic.check and check-quests → ALL PASSED. Commit.

### Task 4: Word Smash+ plays the daily set

**Files:** Modify `word-smash-plus/sq-module.html`, `word-smash-plus/tests/plus.check.js`; rebuild.

- [ ] Add to plus.check: owned quest page shows "Day N of 20"; answering 5 right fills the pentagon and stores `best[id+':'+set]`; hub card shows `/100`.
- [ ] Run → FAIL. Implement as Task 3 (same `DW` calls). Rebuild. All checks → ALL PASSED. Commit.

### Tasks 5–16: Research content, one task per group

Groups: 5 Science (9 subjects), 6 Nature (6), 7 Space (2), 8 Math and logic (3), 9 Technology (1), 10 People and society (4), 11 Building and making (2), 12 Art (2), 13 Money (1), 14 Places (3), 15 History (3), 16 Pop culture (3).

**Files:** Modify `data/quests/<id>.json` for each subject in the group.

For each subject:
- [ ] Research: fetch the subject's Wikipedia glossary (`action=parse&page=Glossary_of_…&prop=wikitext`) or, where none exists (history, artists, cities, countries, pop culture decades), the main article and its linked articles; use WordNet topic domains where useful. Record every page used in `src`.
- [ ] Pick 95 new words (not already used anywhere in `data/quests`), mixing well-known and stretch words.
- [ ] Write 38 trivia items (fact taken from the named article, `src` set) and 57 meaning items, placed by the slot rule.
- [ ] Run `node tools/check-quests.js --partial <ids>` → ALL PASSED for the group.
- [ ] Commit the group.

### Task 17: Ship

- [ ] `node tools/check-quests.js` (full, 3,900 words) → ALL PASSED; build; magic, plus and daily checks → ALL PASSED.
- [ ] Spot-check 3 random trivia per subject against their `src` article; fix any wrong.
- [ ] Screenshots: quest map, a day-7 quest on desktop and phone, Sources line.
- [ ] Update both artifacts; push `claude/blissful-darwin-933ley`; ask the user before copying to `main`.
