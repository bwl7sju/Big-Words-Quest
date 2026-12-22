# More Side Quests Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Drop the Prefixes/Suffixes Side Quests, add 19 subject quests (39 total) in new groups, on both pages.

**Architecture:** The quest list lives once, in `side-quests/index.html` (`const QUESTS`, `const GROUPS`). `word-smash-plus/build.py` copies QUESTS into Word Smash+; GROUPS is duplicated in `word-smash-plus/sq-module.html`.

**Tech Stack:** Plain HTML/JS, Python build script, Node + Playwright checks.

**Spec:** `docs/superpowers/specs/2026-12-22-more-side-quests-design.md`

## Global Constraints

- Quest entry shape unchanged: `{id,name,grp,c,blurb,w:[[word,meaning,question,correct,wrong,wrong,wrong,spell] x5]}`; text escaped as in existing entries (`\u2019` etc.).
- GROUPS order: `['Science','Nature','Space','Math and logic','Technology','People and society','Building and making','Art','Money','Places','History','Pop culture']`.
- New ids: `computer-science, astrology, physics, ecology, psychology, sociology, economics, anthropology, mathematics, logic, statistics, geography, environmental-science, genetics, microbiology, zoology, astronomy, meteorology, biophysics`. Name for computers: "Computer science".
- Counts in copy: 39 quests, 195 words/spells.
- Astrology framed as tradition/history, never as science.

## Review Focus

- Saved demo membership owning `prefix`/`suffix` → those drop, member still has valid quests (already handled by `s.owned.filter(o=>byId[o.id])`; covered in Task 3 check).
- "Skip to next month" must stop at 39, not 22 (hard-coded `>=22` in sq-module).
- Long new quest names/spells (e.g. "Environmental science") must not overflow cards on a phone.
- Saved standalone progress for `prefix`/`suffix` (`bwq-side-quests`) must not break the map or spellbook counts.
- Every trivia question has exactly one right answer among four distinct options.

---

### Task 1: Quest-list check

**Files:** Create `side-quests/tests/quests.check.js`

- [ ] Write a Node script that extracts `QUESTS` and `GROUPS` from `side-quests/index.html` (eval the array literals) and asserts: 39 quests; unique ids; ids include the 19 new ones and exclude `prefix`,`suffix`; every quest has 5 words of 8 non-empty strings; answers (fields 3–6) are 4 distinct values; every `grp` is in GROUPS; every group has ≥1 quest; no `Word parts`. Prints `ALL PASSED` or fails with exit 1.
- [ ] Run `node side-quests/tests/quests.check.js` → FAIL (22 quests).

### Task 2: New quests on the Side Quests page

**Files:** Modify `side-quests/index.html`

- [ ] Remove `prefix` and `suffix` entries; set new `grp` on existing quests per spec; replace GROUPS; add the 19 quests (fact-checked trivia, distinct colours from the existing palette style).
- [ ] Update copy: lead "39 quests", tallies/vocab page "195", meta description "39 themed side quests".
- [ ] Run Task 1 check → `ALL PASSED`; run `node shared/magic.check.js` → ALL PASSED.
- [ ] Commit.

### Task 3: Word Smash+

**Files:** Modify `word-smash-plus/sq-module.html`, `word-smash-plus/build.py`, `word-smash-plus/tests/plus.check.js`; regenerate `word-smash-plus/index.html`

- [ ] Update `plus.check.js`: 22 → 39 everywhere; add check: membership saved with `owned:[{id:'prefix',month:1}]` loads as a member with ≥1 valid quest and no `prefix` card.
- [ ] Run → FAIL.
- [ ] sq-module: new GROUPS; `#sqSkip` limit `QUESTS.length`; lead "39". build.py: "22" → "39" in home/card/perk copy.
- [ ] `python3 word-smash-plus/build.py`; run plus.check.js and magic.check.js → ALL PASSED.
- [ ] Commit.

### Task 4: Ship

- [ ] Screenshots (desktop + phone) of both Side Quests maps and one new quest; check no sideways scroll.
- [ ] Republish both artifacts; push branch; ask the user before copying to `main`.
