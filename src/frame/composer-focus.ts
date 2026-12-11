import type { AiPlacement } from "./frame-machine.ts";

// Whether opening the assistant should put the cursor in its
// composer. Only an opening does it (minimized to anything else);
// a move between open forms leaves the focus where the reader put
// it. A touch screen is left alone too: focusing there raises the
// software keyboard, which the reader did not ask for by opening a
// panel.
export const shouldFocusComposer = (
  previous: AiPlacement,
  next: AiPlacement,
  coarsePointer: boolean,
): boolean => previous === "minimized" && next !== "minimized" && !coarsePointer;
