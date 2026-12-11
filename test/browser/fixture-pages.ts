// The browser tests run against the built site (the frozen corpus in the
// test-wiki submodule). A test that opens a corpus page relies on it being
// what it is: the pages below name their property, asserted as a precondition.

// Pages used: /Wikinder (ordinary, translated, RTL in /ar) for frame and
// navigation; /Bear-arithmetic (code) and /LilyPond (long, contents) for
// layout; /Ultimate-math-formulas for mathjax; the six homes for coverage.

export const fixturePrecondition = (holds: boolean, page: string, property: string): void => {
  if (!holds) {
    throw new Error(
      `fixture broken: ${page} must ${property}. The test wiki is the ` +
        "frozen fixture (see fixture-pages.ts); if the page changed, " +
        "the fixture changed, not the code.",
    );
  }
};
