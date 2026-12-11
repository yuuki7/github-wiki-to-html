// The corpus pages the browser specs rely on, and the property each is
// relied on for, are listed in this directory's README. Two properties
// are asserted through fixturePrecondition, so a changed fixture fails
// as a broken fixture, not as broken code; the rest are conventions.

export const fixturePrecondition = (holds: boolean, page: string, property: string): void => {
  if (!holds) {
    throw new Error(
      `fixture broken: ${page} must ${property}. The test wiki is the ` +
        "frozen fixture (see the browser-test README); if the page changed, " +
        "the fixture changed, not the code.",
    );
  }
};
