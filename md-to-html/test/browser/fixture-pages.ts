// The browser tests run against the built site, and the
// site is built from the test wiki — the frozen fixture
// copy of the corpus, held as the `test-wiki` submodule.
// A test that opens a corpus page relies on the page being
// what it is; this manifest names, for each page the specs
// use, the property they rely on. Frame and layout tests
// rely only on a page's kind (an article, a home), which
// any such page would satisfy. The two content properties
// — code-math on the mathematics page, a code block on the
// arithmetic page — are asserted as preconditions by the
// tests that rely on them, so a change to the fixture
// fails as a broken fixture, not as broken code.
//
//   /Wikinder — an ordinary article, with versions in the
//     other languages (among them /ar/Wikinder, right-to-
//     left). Frame, navigation, menu and window tests.
//   /Bear-arithmetic — an article carrying an Expressive
//     Code block with a copy button (the copy test in
//     interaction.spec), and a short article for the menu
//     and layout tests.
//   /LilyPond-sheet-music — an article long enough to
//     scroll, with a contents list. Layout and assistant
//     tests.
//   /Ultimate-math-formulas — mathematics in GitHub's
//     code form, $`...`$, typeset with glyphs from the
//     Euler font (mathjax.spec).
//   /Next-prime-after-11-is-1111111111111111111 — an
//     article with a very long title (page-style.spec).
//   /, /ja, /de, /zh, /zh-hant, /ar — the six language
//     home pages (coverage.spec).

export function fixturePrecondition(
  holds: boolean,
  page: string,
  property: string,
): void {
  if (!holds) {
    throw new Error(
      `fixture broken: ${page} must ${property}. The test wiki is the ` +
        "frozen fixture (see fixture-pages.ts); if the page changed, " +
        "the fixture changed, not the code.",
    );
  }
}
