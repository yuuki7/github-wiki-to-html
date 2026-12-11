import type { AiPlacement } from "./frame-machine.ts";

// Focus the composer only on opening from minimized, and never with a
// coarse pointer, where focus raises the keyboard unbidden.
export const shouldFocusComposer = (
  previous: AiPlacement,
  next: AiPlacement,
  coarsePointer: boolean,
): boolean => previous === "minimized" && next !== "minimized" && !coarsePointer;
