# Word Smash / Word Smash+ plans and Legal page — design

Approved by the user on 2026-12-22.

## Intent
One game, **Word Smash** (free daily prefix/suffix puzzle, Root Hunt, Frankenword, with ad space). **Word Smash+** is the paid membership and the only way to play Side Quests beyond one free sample. Add one combined **Legal** page (Terms of Service + Privacy Policy) that describes the real plans, ready for launch.

## Plans (user's words, then decisions)
- "Word Smash+ are for paying members only. Annual payments allow for all side quest subjects, monthly allows for a new side quest subject at random per month. Player can cancel anytime."
- **Yearly $29.99:** 7-day free trial. "The 7-day trial period allows for 5 subjects to be played, after the trial period ends all subjects are enabled." The player picks the 5 (my call; user approved).
- **Monthly $4.99:** one new subject at random each month (first one on joining).
- **Monthly → yearly:** all 39 unlock at once (no trial).
- **Cancel anytime:** subjects already unlocked stay playable forever (daily sets keep rotating); no new ones arrive. Cancelling during the yearly trial locks the 5 trial subjects again (never paid; my proposal, approved).
- **Refunds:** none after a payment; app-store purchases follow the store's rules.
- **Free sample:** Astronomy is playable by everyone, in Word Smash and on the standalone Side Quests page (my call: it already has 100 words). Every other subject shows locked with "Join Word Smash+".
- **Ads:** free players see the ad space; Word Smash+ members don't. Under-13 kids version shows no ads and saves nothing.
- Payments are still a demo (no real charge); the page keeps "Preview only" wording and demo controls (skip month, end trial, end membership) until a payment provider is chosen.

## Naming
- App title/brand: "Big Words Quest: Word Smash"; paid tier "Word Smash+" everywhere "Big Words+" appears today. Folder `word-smash-plus/` keeps its name so links don't break (my call).

## Legal page
- One combined page, shown as a full-screen panel (`#legal`) inside both pages, from one source file, because each claude.ai artifact is a separate page with no shared folder. Opens from every footer, from the birthday question, and from the kids version, and sits above the birthday overlay.
- Operator "Big Words Quest", contact bigwordsquest@gmail.com, United States law (no personal name). Effective December 22, 2026.
- Terms: who may use it (under-13 kids version), plans/prices/trial/cancel/no refunds/what you keep, ads for free players, acceptable use, content accuracy (trivia from Wikipedia, may contain mistakes; Wikipedia text is CC BY-SA and our meanings are our own words), no warranty, limitation of liability, changes, contact.
- Privacy: what's stored (progress, membership demo state, age band — not the birthday) only in the browser; how to delete (clear site data); children; outside services (Google Fonts, hosting on claude.ai / GitHub Pages, Wikipedia links); future payment processor and ad partners named once chosen; no selling of data; changes; contact.
- Plain language, accurate to today's app. A short note says it is a template to be reviewed by a lawyer before real payments or ads start (shown in our report to the user, not on the page).

## Approaches considered
- Separate `legal/` page vs. in-page panel: separate page breaks on claude.ai artifacts; panel chosen.
- Yearly trial subjects random vs. player-picked: player-picked chosen.

## Non-goals
Real payments, real ads, accounts or servers.
