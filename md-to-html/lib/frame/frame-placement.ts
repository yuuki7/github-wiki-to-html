import type { AiPlacement } from "../types.ts";

export type FramePlacementAction =
  | { type: "toggle"; narrowScreen: boolean }
  | { type: "set"; placement: AiPlacement };

// Pure state transition for the AI assistant's placement within the frame.
export function framePlacementReducer(
  state: AiPlacement,
  action: FramePlacementAction,
): AiPlacement {
  switch (action.type) {
    case "toggle":
      return state === "minimized"
        ? action.narrowScreen
          ? "floating"
          : "docked"
        : "minimized";
    case "set":
      return action.placement;
  }
}

// Effective placement shown on screen: a docked panel cannot stand
// alongside the article on narrow screens, so it floats instead.
export function resolveEffectivePlacement(
  placement: AiPlacement,
  narrowScreen: boolean,
): AiPlacement {
  return placement === "docked" && narrowScreen ? "floating" : placement;
}
