// The frame's state machine: placement and everything that moves with it --
// the drawer's openness, the floating window's arrangement and gestures --
// as one statechart. Hooks only bind it to the environment (screen kind,
// panel fit, viewport, presses, navigation) and read it back; geometry
// stays in the arrangement functions, chat state in the AI SDK.

import { type StateValue, setup } from "xstate";
export type AiPlacement = "minimized" | "docked" | "floating" | "fullscreen";
import {
  type ScreenSize,
  type TapPoint,
  type WindowArrangement,
  type WindowPlace,
  type WindowRect,
  dragWindow,
  emptyArrangement,
  isTap,
  resizeWindow,
  takeSize,
} from "./window-arrangement.ts";

export type FrameEvent =
  | { type: "placement.set"; placement: AiPlacement }
  | { type: "placement.toggle" }
  | { type: "drawer.set"; open: boolean }
  | { type: "navigation" }
  | { type: "screen.narrowChanged"; narrowScreen: boolean }
  | { type: "sidebar.fitChanged"; fits: boolean }
  | { type: "viewport.changed"; viewport: ScreenSize }
  | { type: "window.arrangementRestored"; arrangement: WindowArrangement }
  | { type: "page.pressStarted"; point: TapPoint; menuStood: boolean }
  | { type: "page.pressEnded"; point: TapPoint; eligible: boolean }
  | { type: "page.pressCancelled" }
  | { type: "window.dragStarted" }
  | { type: "window.dragMoved"; place: WindowPlace }
  | { type: "window.dragStopped" }
  | { type: "window.resizeStarted" }
  | { type: "window.resized"; rect: WindowRect }
  | { type: "window.resizeStopped" };

export interface FrameContext {
  narrowScreen: boolean;
  sidebarFits: boolean;
  drawerOpen: boolean;
  // Viewport size; null until the client binding first reads it.
  viewport: ScreenSize | null;
  arrangement: WindowArrangement;
  // Press in flight and whether a drawer popup stood when it began; that
  // press must not also dismiss the window.
  tapStart: TapPoint | null;
  menuStoodAtPress: boolean;
}

// Effective placement shown on screen: a docked panel
// cannot stand alongside the article on narrow screens,
// so it floats instead.
export const effectivePlacementOf = (placement: AiPlacement, narrowScreen: boolean): AiPlacement =>
  placement === "docked" && narrowScreen ? "floating" : placement;

// Placement named by a state value; anything but one known placement
// throws.
export const placementOf = (value: StateValue): AiPlacement => {
  const keys = typeof value === "string" ? [value] : Object.keys(value);
  if (keys.length !== 1) {
    throw new Error(`Unexpected frame state shape: ${JSON.stringify(value)}`);
  }
  const placement = keys[0];
  if (
    placement !== "minimized" &&
    placement !== "docked" &&
    placement !== "floating" &&
    placement !== "fullscreen"
  ) {
    throw new Error(`Unexpected frame placement: ${String(placement)}`);
  }
  return placement;
};

// Drawer rule: on an effective-placement or narrowness change, close it
// only when landing outside docked/fullscreen on a wide screen.
const drawerOpenAfter = (
  previous: { placement: AiPlacement; narrowScreen: boolean; drawerOpen: boolean },
  next: { placement: AiPlacement; narrowScreen: boolean },
): boolean => {
  const previousEffective = effectivePlacementOf(previous.placement, previous.narrowScreen);
  const nextEffective = effectivePlacementOf(next.placement, next.narrowScreen);
  if (previousEffective === nextEffective && previous.narrowScreen === next.narrowScreen) {
    return previous.drawerOpen;
  }
  if (nextEffective !== "docked" && nextEffective !== "fullscreen" && !next.narrowScreen) {
    return false;
  }
  return previous.drawerOpen;
};

const frameSetup = setup({
  types: {
    context: {} as FrameContext,
    events: {} as FrameEvent,
  },
});

const { assign } = frameSetup;

const closeDrawerForMove = (from: AiPlacement, to: AiPlacement) =>
  assign(({ context }: { context: FrameContext }) => ({
    drawerOpen: drawerOpenAfter(
      { placement: from, narrowScreen: context.narrowScreen, drawerOpen: context.drawerOpen },
      { placement: to, narrowScreen: context.narrowScreen },
    ),
  }));

const isAskedFor = (event: FrameEvent, placement: AiPlacement): boolean =>
  event.type === "placement.set" && event.placement === placement;

// Placement, toggle and narrowness transitions shared by every placement;
// re-setting the current placement is a no-op.
const placementEvents = (from: AiPlacement) => ({
  "placement.set": [
    {
      guard: ({ event }: { event: FrameEvent }) => isAskedFor(event, from),
    },
    {
      target: "minimized",
      guard: ({ event }: { event: FrameEvent }) => isAskedFor(event, "minimized"),
      actions: closeDrawerForMove(from, "minimized"),
    },
    {
      target: "docked",
      guard: ({ event }: { event: FrameEvent }) => isAskedFor(event, "docked"),
      actions: closeDrawerForMove(from, "docked"),
    },
    {
      target: "floating",
      guard: ({ event }: { event: FrameEvent }) => isAskedFor(event, "floating"),
      actions: closeDrawerForMove(from, "floating"),
    },
    {
      target: "fullscreen",
      guard: ({ event }: { event: FrameEvent }) => isAskedFor(event, "fullscreen"),
      actions: closeDrawerForMove(from, "fullscreen"),
    },
  ],
  "placement.toggle":
    from === "minimized"
      ? [
          {
            target: "floating",
            guard: ({ context }: { context: FrameContext }) => context.narrowScreen,
            actions: closeDrawerForMove("minimized", "floating"),
          },
          {
            target: "docked",
            actions: closeDrawerForMove("minimized", "docked"),
          },
        ]
      : [
          {
            target: "minimized",
            actions: closeDrawerForMove(from, "minimized"),
          },
        ],
  "screen.narrowChanged": {
    actions: assign(({ context, event }: { context: FrameContext; event: FrameEvent }) => {
      if (event.type !== "screen.narrowChanged") {
        return {};
      }
      return {
        narrowScreen: event.narrowScreen,
        drawerOpen: drawerOpenAfter(
          { placement: from, narrowScreen: context.narrowScreen, drawerOpen: context.drawerOpen },
          { placement: from, narrowScreen: event.narrowScreen },
        ),
      };
    }),
  },
});

const recordPress = assign({
  tapStart: ({ event }: { event: FrameEvent }) =>
    event.type === "page.pressStarted" ? event.point : null,
  menuStoodAtPress: ({ event }: { event: FrameEvent }) =>
    event.type === "page.pressStarted" ? event.menuStood : false,
});

const clearPress = assign({ tapStart: null, menuStoodAtPress: false });

const applyDrag = assign({
  arrangement: ({ context, event }: { context: FrameContext; event: FrameEvent }) =>
    event.type === "window.dragMoved"
      ? dragWindow(context.arrangement, event.place)
      : context.arrangement,
});

const applyResize = assign({
  arrangement: ({ context, event }: { context: FrameContext; event: FrameEvent }) =>
    event.type === "window.resized"
      ? resizeWindow(context.arrangement, event.rect)
      : context.arrangement,
});

// A page tap minimizes the window: caller-eligible at both ends, quick,
// stationary, scroll-free, and no drawer stood at its start.
const tapDismisses = ({ context, event }: { context: FrameContext; event: FrameEvent }) =>
  event.type === "page.pressEnded" &&
  event.eligible &&
  context.tapStart !== null &&
  !context.menuStoodAtPress &&
  isTap(context.tapStart, event.point);

// Window gestures shared by floating and docked: page taps dismiss,
// drags/resizes move it, and a recorded press survives entering either
// gesture.
const windowInteraction = (from: "docked" | "floating") => ({
  initial: "idle" as const,
  states: {
    idle: {
      on: {
        "page.pressStarted": { target: "pressing", actions: recordPress },
        "window.dragStarted": { target: "dragging" },
        "window.dragMoved": { target: "dragging", actions: applyDrag },
        "window.resizeStarted": { target: "resizing" },
        "window.resized": { target: "resizing", actions: applyResize },
      },
    },
    pressing: {
      on: {
        "page.pressStarted": { actions: recordPress },
        "page.pressEnded": [
          { target: "#frame.minimized", guard: tapDismisses, actions: clearPress },
          { target: "idle", actions: clearPress },
        ],
        "page.pressCancelled": { target: "idle", actions: clearPress },
        "window.dragStarted": { target: "dragging" },
        "window.dragMoved": { target: "dragging", actions: applyDrag },
        "window.resizeStarted": { target: "resizing" },
        "window.resized": { target: "resizing", actions: applyResize },
        // Crossing screen kinds mid-press cancels the press; its start was
        // judged under the old layout.
        "screen.narrowChanged": {
          target: "idle",
          actions: [placementEvents(from)["screen.narrowChanged"].actions, clearPress],
        },
      },
    },
    dragging: {
      on: {
        "window.dragMoved": { actions: applyDrag },
        "window.dragStopped": { target: "idle" },
        "page.pressStarted": { actions: recordPress },
        "page.pressEnded": [
          { target: "#frame.minimized", guard: tapDismisses, actions: clearPress },
          { actions: clearPress },
        ],
        "page.pressCancelled": { actions: clearPress },
      },
    },
    resizing: {
      on: {
        "window.resized": { actions: applyResize },
        "window.resizeStopped": { target: "idle" },
        "page.pressStarted": { actions: recordPress },
        "page.pressEnded": [
          { target: "#frame.minimized", guard: tapDismisses, actions: clearPress },
          { actions: clearPress },
        ],
        "page.pressCancelled": { actions: clearPress },
      },
    },
  },
  // Take the default size once the window is effectively floating and the
  // viewport is known; until then standingRect derives it per render.
  always: {
    guard: ({ context }: { context: FrameContext }) =>
      context.arrangement.size === null &&
      context.viewport !== null &&
      (from === "floating" || context.narrowScreen),
    actions: assign(({ context }: { context: FrameContext }) =>
      context.viewport === null
        ? {}
        : {
            arrangement: takeSize(
              context.arrangement,
              context.viewport,
              context.narrowScreen ? "narrow" : "wide",
            ),
          },
    ),
  },
  // Leaving either placement forgets a press in flight, docked-to-floating
  // included.
  exit: clearPress,
});

export const frameMachine = frameSetup.createMachine({
  id: "frame",
  initial: "minimized",
  context: {
    narrowScreen: false,
    sidebarFits: false,
    drawerOpen: false,
    viewport: null,
    arrangement: emptyArrangement,
    tapStart: null,
    menuStoodAtPress: false,
  },
  on: {
    "drawer.set": {
      actions: assign({
        drawerOpen: ({ event }: { event: FrameEvent }) =>
          event.type === "drawer.set" ? event.open : false,
      }),
    },
    // Navigation closes the drawer so it does not carry onto the next page.
    navigation: {
      actions: assign({ drawerOpen: false }),
    },
    "sidebar.fitChanged": {
      actions: assign({
        sidebarFits: ({ event }: { event: FrameEvent }) =>
          event.type === "sidebar.fitChanged" ? event.fits : false,
      }),
    },
    "viewport.changed": {
      actions: assign({
        viewport: ({ event }: { event: FrameEvent }) =>
          event.type === "viewport.changed" ? event.viewport : null,
      }),
    },
    // Stored arrangement applied after hydration; it cannot be initial
    // context without a server/client mismatch.
    "window.arrangementRestored": {
      actions: assign({
        arrangement: ({ event }: { event: FrameEvent }) =>
          event.type === "window.arrangementRestored" ? event.arrangement : emptyArrangement,
      }),
    },
  },
  states: {
    minimized: frameSetup.createStateConfig({
      on: placementEvents("minimized"),
    }),
    docked: frameSetup.createStateConfig({
      ...windowInteraction("docked"),
      on: placementEvents("docked"),
    }),
    floating: frameSetup.createStateConfig({
      ...windowInteraction("floating"),
      on: placementEvents("floating"),
    }),
    fullscreen: frameSetup.createStateConfig({
      on: placementEvents("fullscreen"),
    }),
  },
});
