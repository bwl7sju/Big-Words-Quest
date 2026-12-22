# More Side Quests: design (short)

**Intent.** Make Big Words+ worth paying for with more subjects, and stop the paid Side Quests from repeating the free game.

**What changes**
- Free main game: unchanged. The Daily puzzle of prefixes and suffixes stays.
- Remove the Side Quests "Word parts" group (Prefixes, Suffixes): it repeats the Daily puzzle.
- Add 19 quests: Computer science, Astrology, Physics, Ecology, Psychology, Sociology, Economics, Anthropology, Mathematics, Logic, Statistics, Geography, Environmental science, Genetics, Microbiology, Zoology, Astronomy, Meteorology, Biophysics.
  Each: 5 big words, each with meaning, one multiple-choice trivia question (1 right, 3 wrong), and a named Sage spell. Same as today.
  Astrology is presented as an old tradition and its history, not as science.
- Pop culture: unchanged (80s, 90s, 2000s).
- Total 39 quests (195 words). Text that says 22 now says 39.
- Groups, in order: Science (Geology, Earth science, Chemistry, Biology, Physics, Biophysics, Genetics, Microbiology, Meteorology); Nature (Animals, Insects, Birds, Zoology, Ecology, Environmental science); Space (Astronomy, Astrology); Math and logic (Mathematics, Logic, Statistics); Technology (Computer science); People and society (Psychology, Sociology, Anthropology, Economics); Building and making; Art; Money; Places (Cities, Countries, Geography); History; Pop culture.
- Applies to both pages: standalone Side Quests and Word Smash+ (which copies the quest list at build time).
- Saved demo memberships that hold Prefixes/Suffixes simply drop them (the app already ignores unknown quests) and get new quests in their place.

**Non-goals.** No change to the Daily puzzle, Sage's animations, membership rules, or look.

**Approaches.** (1) Edit the one quest list in the Side Quests page and rebuild Word Smash+ from it (chosen: one source of truth, as today). (2) Keep separate lists per page (rejected: they'd drift apart).

**Checks.** Every quest has exactly 5 words with 4 distinct answers; trivia answers fact-checked; existing magic and membership checks updated to 39 and passing; screenshots of both pages.
