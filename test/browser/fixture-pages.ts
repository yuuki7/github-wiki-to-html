// The browser tests run against the built site, built from the test wiki:
// the frozen fixture corpus, held as a submodule. A test that opens a corpus
// page relies on the page being what it is, so this manifest names, for each
// page the specs use, the property they rely on. The content properties are
// asserted as preconditions, so a fixture change fails as a broken fixture.

// /Wikinder: an ordinary article, with versions in the other languages
// (among them /ar/Wikinder, right-to-left). Frame, navigation, menu and
// window tests.

// /Bear-arithmetic: an Expressive Code block with a copy button (the copy
// test, precondition-asserted), and a short article for menu and layout.

// /LilyPond-sheet-music: long enough to scroll, with a contents list.
// Layout and assistant tests.

// /Ultimate-math-formulas: mathematics in GitHub's code form, $`...`$,
// typeset with Euler glyphs (precondition-asserted).

// /Next-prime-after-11-is-1111111111111111111: a very long title, for the
// page-style test.

// /, /ja, /de, /zh, /zh-hant, /ar: the six language home pages, for the
// coverage test.

export const fixturePrecondition = (holds: boolean, page: string, property: string): void => {
  if (!holds) {
    throw new Error(
      `fixture broken: ${page} must ${property}. The test wiki is the ` +
        "frozen fixture (see fixture-pages.ts); if the page changed, " +
        "the fixture changed, not the code.",
    );
  }
};
