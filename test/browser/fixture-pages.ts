// The corpus pages the browser specs open; the manifest of what each spec
// relies on is in AGENTS.md. A precondition failure means the fixture changed,
// not the code.

export const fixturePrecondition = (holds: boolean, page: string, property: string): void => {
  if (!holds) {
    throw new Error(
      `fixture broken: ${page} must ${property}. The test wiki is the ` +
        "frozen fixture (see AGENTS.md); if the page changed, " +
        "the fixture changed, not the code.",
    );
  }
};
