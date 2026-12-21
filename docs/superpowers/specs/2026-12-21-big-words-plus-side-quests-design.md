# Big Words+ Side Quests: design

## Intent
Turn the 22 Side Quests into the paid Big Words+ content of Word Smash. Free players keep the original
prefix/suffix game; members collect one new subject quest a month. The monthly drip gives members a reason
to stay subscribed. Test-prep packs are dropped entirely.

## Goals
- One combined app: a new copy of Word Smash with a members-only **Side Quests** tab.
- Free players: the Word Smash main game only (Daily puzzle with Explorers / Word Wizards, the prefix/suffix
  "starter quest"). Other existing free modes stay as they are.
- Big Words+ members: the 22 subject side quests (5 words, trivia, wizard Sage spells and fumbles).
- Each month a member is given one quest at random from the ones they don't own, until all 22 are collected.
- Big Words+ page: "Test-prep packs" perk replaced by "A new Side Quest every month until you've collected all 22".

## Non-goals
- Real payments or real monthly delivery (needs App Store / Google Play billing later).
- Changing the existing Word Smash or Side Quests pages; they stay as they are.

## Anti-goals
- Free players must not be able to play a locked quest.
- Nothing may suggest a real charge was made.

## Constraints
- A claude.ai page can't take payments; membership and monthly unlocks are a demo kept in this browser.

## Approaches
- **A. One combined app (chosen by the user).** New page copied from Word Smash with Side Quests built in.
  One app for everyone; membership state lives in one place.
- B. Two linked pages: Word Smash free, separate Side Quests page gated. Simpler, but players hop between
  pages and membership wouldn't carry across reliably.

## How it works (demo)
- Non-members see the Side Quests tab with all 22 quests behind padlocks and a "Join Big Words+" button.
- Big Words+ page: same prices as now ($4.99/month, $29.99/year, placeholders). "Start demo membership"
  replaces "Coming soon" and is labeled as a preview with no charge.
- Joining gives Month 1's random quest right away, with Sage announcing "A new quest arrived!".
- "Skip to next month (demo)" gives the next random quest so the drip can be seen without waiting.
- A collection bar shows "4 of 22 quests collected" and which month each quest arrived.
- "End demo membership" returns to the free view (owned quests lock again).

## Left to the builder
- Exact placement of the tab and lock styling, keeping Word Smash's plum night look.
