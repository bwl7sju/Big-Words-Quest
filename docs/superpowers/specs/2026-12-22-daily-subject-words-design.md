# Daily words for every Side Quest: design

**Intent.** Give players a reason to come back every day: each subject quest serves 5 new big words a day, researched from trusted sources, for as many days as the content allows.

**Chosen size (user picked Option B).** 100 words per subject, 39 subjects = 3,900 words, 20 days of fresh words per subject.

## What the player sees
- Each quest shows **"Today's 5 words"** (Day N of 20). The set changes at local midnight and is the same for everyone that day.
- Day 1 of every subject is today's existing hand-written 5 words.
- Each later day: **2 trivia questions** (like today) + **3 meaning questions** ("What does *word* mean?", 4 meanings to choose from, the wrong ones taken from other words in the same subject).
- After Day 20 the cycle starts again from Day 1.
- Study step, Sage's spells, fumbles, pentagon of stars and shooting star all work as today on each day's 5.
- Quest map card shows words learned (out of 100) and whether today's 5 are done.
- Vocabulary lists and Sage's spellbook show one subject at a time (picker), not 3,900 rows at once.
- Each quest shows a short **Sources** line linking the Wikipedia pages used.
- Word Smash+: members still collect one subject per month; every collected subject then has its daily 5. Free players: no change.

## Content rules
- Sources: Wikipedia (subject glossaries and articles) and Princeton WordNet. Britannica could not be enabled.
- Meanings written in our own plain words (no copying Wikipedia text), at most ~120 characters, suitable for teens and adults; skip obscure jargon.
- A word appears only once in the whole game.
- Each trivia question: one fact from a named Wikipedia article, 1 right + 3 plausible wrong answers, all four distinct; the article title is stored with the question.
- Per subject: 43 trivia words (5 existing + 38 new) and 57 meaning words.
- Spell names: trivia words keep hand-written spells; meaning words get a generated name from the word (e.g. "Isotope Glow!").

## How it is built (my calls)
- Quest content moves to one file per subject, `data/quests/<id>.json`; a build step injects all of it into the Side Quests page, and Word Smash+ is built from that page as today.
- Daily set = days since a fixed start date, modulo 20. Meaning-question wrong answers chosen with a seeded shuffle so they're stable for the day.
- Saved progress keeps working: spells stay keyed by subject + word number; "best" becomes per subject per day.
- Checks: content check (100 words, 43 trivia, distinct answers, global uniqueness, source on every trivia), daily-set check (same set all day, changes next day, cycles after 20), existing magic and membership checks.

## Approaches considered
1. One data file per subject + build step (chosen): content can be researched subject by subject, checked on its own, and both pages stay in step.
2. Keep everything inside the page as today: a 3,900-word block in one HTML file is hard to edit and review.
3. Load content from a server at play time: the pages are standalone files with no server.

## Non-goals
No change to the free Daily puzzle, membership rules, Sage's look, or pop culture decades.
