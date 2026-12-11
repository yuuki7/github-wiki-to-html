# test/browser

Playwright tests against the built site (`pnpm exec nx test-browser`, which
builds first).

The specs rely on a few corpus pages, and on specific properties of them.
Two of those properties are asserted as preconditions, through
`fixturePrecondition`, so a changed fixture fails as a broken fixture, not
as broken code. The rest are conventions; this list keeps them visible, so
editing the test wiki does not break a spec silently.

- `/Wikinder`: an ordinary article, with versions in the other languages
  (among them `/ar/Wikinder`, right-to-left). Frame, navigation, menu,
  header, layout, style and assistant tests.
- `/Bear-arithmetic`: Expressive Code copy button (precondition-asserted);
  TOC depths 2-3, a table, and prose spacing for interaction, menu, layout
  and style tests.
- `/LilyPond-sheet-music`: long enough to scroll, with wide content (table,
  images). Assistant, interaction, window and layout tests.
- `/Ultimate-math-formulas`: mathematics in GitHub's code form, $`...`$
  (precondition-asserted); Euler typesetting is asserted as the result.
- `/Next-prime-after-11-is-1111111111111111111`: inline code inside a table
  cell, for the code-size ratio test.
- `/`, `/ja`, `/de`, `/zh`, `/zh-hant`, `/ar`: the six language home pages,
  for the coverage test.
- `/Anemone`: Chinese original served at the root; home list links
  `/en/Anemone`. Navigation test.
