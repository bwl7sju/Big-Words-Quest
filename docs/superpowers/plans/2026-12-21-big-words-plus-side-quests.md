# Big Words+ Side Quests Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new copy of Word Smash where the 22 Side Quests are a members-only Big Words+ tab, one random quest unlocked per membership month.

**Architecture:** `word-smash-plus/index.html` = Word Smash (copied unchanged) + a spliced-in Side Quests module (CSS with `sq-` class names, two `<section>` views, one `<script>` block placed before Word Smash's script exposing `window.SQ`). Word Smash's `route()` calls `window.SQ` for the new views and the Big Words+ page.

**Tech Stack:** Single HTML page, plain JS, localStorage; Playwright for checks.

**Spec:** `docs/superpowers/specs/2026-12-21-big-words-plus-side-quests-design.md`

## Global Constraints
- Perk text: "A new Side Quest every month until you've collected all 22". No "test-prep" text anywhere.
- Prices unchanged: $4.99 / month, $29.99 / year (placeholders).
- Demo labels: "Start demo membership", "Skip to next month (demo)", "End demo membership"; note "Preview only. No charge is made."
- Membership state key `bwq-plus` = `{member:bool, since:"YYYY-MM-DD", skip:int, owned:[{id, month}]}`; spell progress key `bwq-side-quests` (same as Side Quests page).

## Review Focus
- Non-member opens `#sq-geology` directly → redirected to the Side Quests hub, quest stays locked.
- Member skips past month 22 → "all 22 collected", skip button disabled, no duplicates.
- End membership then rejoin → owned list restarts at month 1 (fresh random order).
- Corrupt or missing `bwq-plus` → treated as non-member, page still works.
- Under-13 mode → unchanged; Side Quests not reachable.

---

### Task 1: Copy Word Smash and splice in the Side Quests module

**Files:** Create `word-smash-plus/index.html` (copy of artifact e1b3b3df… index.html), `word-smash-plus/sq-module.html` (source of the spliced parts), `word-smash-plus/build.py` (splice script).

**Interfaces — Produces:** `window.SQ = {hub(), quest(id), plus(), owns(id)}`; views `#side-quests`, `#sq-<quest id>`.

- [ ] Step 1: Write Playwright check `tests/plus.check.js` asserting: nav has "Side Quests"; non-member hub shows 22 padlocks; `#sq-geology` as non-member lands on `#side-quests`; Big Words+ page has no "Test-prep"; join → 1 owned quest; skip ×25 → 22 owned, unique; end → 0 playable; no page errors.
- [ ] Step 2: Run it against the plain copy → fails (no Side Quests tab).
- [ ] Step 3: Build module + splice (nav link, home card text, plus perk + demo controls, route hook, VIEWS).
- [ ] Step 4: Run check → passes; screenshot desktop + 390px phone.
- [ ] Step 5: Commit, publish as new artifact "Big Words Quest: Word Smash+".
