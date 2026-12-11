import type { AiPlacement } from "./frame-machine.ts";

// Whether opening the assistant puts the cursor in its composer: only an
// opening (minimized to anything else), not a move between open forms, and
// never on a touch screen, where focus raises the keyboard unbidden.
export const shouldFocusComposer = (
  previous: AiPlacement,
  next: AiPlacement,
  coarsePointer: boolean,
): boolean => previous === "minimized" && next !== "minimized" && !coarsePointer;
