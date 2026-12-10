// The frame's state machine: the AI assistant's placement
// and everything that moves with it — the sidebar drawer's
// openness, the floating window's arrangement and its
// gestures — as one explicit statechart, in place of the
// reducer and the judgements that used to be scattered
// through the frame's hooks. The hooks are bindings now:
// they feed the machine its environment (the screen's
// narrowness, the docked panel's fit, the viewport, the
// page's presses, the reader's navigation) as events, and
// read its state back.
//
// The geometry is window-arrangement's, pure as it always
// was; the machine decides only when it is written, and
// to what. The chat's own state is the AI SDK's and is
// not modelled here.

import { type StateValue, setup } from "xstate";
// Where the assistant stands: minimized, or one of its three
// open forms.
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
  // The screen's narrowness, as the media query reports
  // it: an environment reading the binding keeps current.
  narrowScreen: boolean;
  // Whether the left sidebar still fits beside the docked
  // panel at its current width, as the panel's layout
  // reports it.
  sidebarFits: boolean;
  drawerOpen: boolean;
  // The viewport, as the browser reports it; null until
  // the binding first reads it (the window does not stand
  // on the server).
  viewport: ScreenSize | null;
  arrangement: WindowArrangement;
  // The page press in flight, if one is: where and when it
  // began, and whether a drawer stood over the page when
  // it began (a press that closes a drawer is the drawer's
  // own, never the window's dismissal).
  tapStart: TapPoint | null;
  menuStoodAtPress: boolean;
}

// Effective placement shown on screen: a docked panel
// cannot stand alongside the article on narrow screens,
// so it floats instead.
export const effectivePlacementOf = (placement: AiPlacement, narrowScreen: boolean): AiPlacement =>
  placement === "docked" && narrowScreen ? "floating" : placement;

// The placement a state value names: the compound states
// (docked, floating) carry their window interaction as a
// substate, so their value is a map with the placement as
// its one key.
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

// The drawer's rule, carried over from the frame's render
// adjustments: when the reading (docked, effective
// placement, narrowness) changes, leaving the dock on a
// wide screen takes the drawer with it — the drawer's
// control stands only while the panel does. On a narrow
// screen the drawer is that screen's own furniture, and
// fullscreen keeps it too. A change of the panel's fit is
// not in the reading and never closes it.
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

// The drawer's share of a placement move from one named
// placement to another, the screen's narrowness unchanged.
const closeDrawerForMove = (from: AiPlacement, to: AiPlacement) =>
  assign(({ context }: { context: FrameContext }) => ({
    drawerOpen: drawerOpenAfter(
      { placement: from, narrowScreen: context.narrowScreen, drawerOpen: context.drawerOpen },
      { placement: to, narrowScreen: context.narrowScreen },
    ),
  }));

// Whether the event asks for this placement.
const asksFor = (event: FrameEvent, placement: AiPlacement): boolean =>
  event.type === "placement.set" && event.placement === placement;

// The placement events every placement state answers, the
// source state named so the drawer's rule can read the
// move. Setting the placement the frame already has is
// consumed and changes nothing, as the reducer's identical
// return did.
const placementEvents = (from: AiPlacement) => ({
  "placement.set": [
    {
      guard: ({ event }: { event: FrameEvent }) => asksFor(event, from),
    },
    {
      target: "minimized",
      guard: ({ event }: { event: FrameEvent }) => asksFor(event, "minimized"),
      actions: closeDrawerForMove(from, "minimized"),
    },
    {
      target: "docked",
      guard: ({ event }: { event: FrameEvent }) => asksFor(event, "docked"),
      actions: closeDrawerForMove(from, "docked"),
    },
    {
      target: "floating",
      guard: ({ event }: { event: FrameEvent }) => asksFor(event, "floating"),
      actions: closeDrawerForMove(from, "floating"),
    },
    {
      target: "fullscreen",
      guard: ({ event }: { event: FrameEvent }) => asksFor(event, "fullscreen"),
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

// A press ends the window's standing when it was a tap on
// the page: eligible at its end (the binding reads the
// page for that), quick and stationary and scroll-free by
// isTap's judgement, and no drawer stood over the page
// when it began.
const tapDismisses = ({ context, event }: { context: FrameContext; event: FrameEvent }) =>
  event.type === "page.pressEnded" &&
  event.eligible &&
  context.tapStart !== null &&
  !context.menuStoodAtPress &&
  isTap(context.tapStart, event.point);

// The floating window's interaction, the same under
// either placement that can show the window in its
// floating form: the floating placement itself, and the
// docked placement on a narrow screen. The reader's
// gestures on the window are its drags and resizes; the
// page's press is the gesture that puts it away. A press
// already in flight survives a drag or a resize — the
// press and the window's own gestures are separate hands
// — so the drag and resize states record and judge it
// too, exactly as the listeners they replace did.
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
        // A second press replaces the first as the press
        // in flight, as a fresh pointerdown overwrote the
        // remembered start.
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
        // A crossing of the screen's kinds mid-press ends
        // the press: the listeners it replaces were torn
        // down and remade at the crossing, and the press
        // they were following was forgotten.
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
  // Taking the default size: once, when the window first
  // stands in its floating form and the viewport is known.
  // The standing rectangle reads the same size straight
  // from the screen until it is taken (see standingRect),
  // so the taking is a writing, never a visible change.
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
  // Leaving the placement forgets a press in flight, as
  // the listeners' teardown did.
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
    // A navigation closes the drawer, as a full load would
    // leave it closed.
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
    // The reader's arrangement, read back from storage once the page
    // stands: the server has no storage, so it cannot be the initial
    // context without a hydration mismatch.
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
