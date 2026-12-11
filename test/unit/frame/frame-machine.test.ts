import assert from "node:assert/strict";
import { test } from "vitest";
import { createActor, type StateValue } from "xstate";
import {
  type FrameEvent,
  effectivePlacementOf,
  frameMachine,
  placementOf,
} from "../../../src/frame/frame-machine.ts";
import type { TapPoint } from "../../../src/frame/window-arrangement.ts";

// The frame machine's transition table, driven directly:
// the judgements that used to live untested inside
// useFloatingWindow and the frame's render adjustments —
// the tap that puts the window away, the drawer the dock's
// leaving takes with it, the size taken when the window
// first stands — are pinned here as events and states.

type Actor = ReturnType<typeof started>;

const started = () => {
  const actor = createActor(frameMachine);
  actor.start();
  return actor;
};

test("placementOf accepts only a single known top-level frame placement", () => {
  assert.equal(placementOf({ docked: "idle" }), "docked");
  assert.throws(() => placementOf("unknown" as StateValue), /Unexpected frame placement/u);
  assert.throws(() => placementOf({}), /Unexpected frame state shape/u);
  assert.throws(
    () => placementOf({ docked: "idle", floating: "idle" }),
    /Unexpected frame state shape/u,
  );
});

const send = (actor: Actor, event: FrameEvent) => {
  actor.send(event);
};

const placement = (actor: Actor) => placementOf(actor.getSnapshot().value);

const context = (actor: Actor) => actor.getSnapshot().context;

const stands = (actor: Actor, state: string) => actor.getSnapshot().matches(state as never);

const pressAt = (overrides: Partial<TapPoint> = {}): TapPoint => ({
  x: 100,
  y: 200,
  scrollY: 0,
  time: 1000,
  ...overrides,
});

const tapOnPage = (
  actor: Actor,
  overrides: {
    start?: Partial<TapPoint>;
    end?: Partial<TapPoint>;
    menuStood?: boolean;
    eligible?: boolean;
  } = {},
) => {
  send(actor, {
    type: "page.pressStarted",
    point: pressAt(overrides.start),
    menuStood: overrides.menuStood ?? false,
  });
  send(actor, {
    type: "page.pressEnded",
    point: pressAt({ time: 1100, ...overrides.end }),
    eligible: overrides.eligible ?? true,
  });
};

test("the machine starts minimized, the drawer closed, the arrangement empty", () => {
  const actor = started();
  assert.equal(placement(actor), "minimized");
  assert.equal(context(actor).drawerOpen, false);
  assert.equal(context(actor).narrowScreen, false);
  assert.equal(context(actor).sidebarFits, false);
  assert.deepEqual(context(actor).arrangement, { place: null, size: null });
});

test("toggle opens docked on wide screens and floating on narrow screens", () => {
  const wide = started();
  send(wide, { type: "placement.toggle" });
  assert.equal(placement(wide), "docked");

  const narrow = started();
  send(narrow, { type: "screen.narrowChanged", narrowScreen: true });
  send(narrow, { type: "placement.toggle" });
  assert.equal(placement(narrow), "floating");
});

test("toggle minimizes from any open placement", () => {
  for (const open of ["docked", "floating", "fullscreen"] as const) {
    const actor = started();
    send(actor, { type: "placement.set", placement: open });
    send(actor, { type: "placement.toggle" });
    assert.equal(placement(actor), "minimized");
  }
});

test("set transitions directly to the requested placement", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "fullscreen" });
  assert.equal(placement(actor), "fullscreen");
  send(actor, { type: "placement.set", placement: "docked" });
  assert.equal(placement(actor), "docked");
});

test("effectivePlacementOf demotes docked to floating on narrow screens", () => {
  assert.equal(effectivePlacementOf("docked", true), "floating");
  assert.equal(effectivePlacementOf("docked", false), "docked");
  assert.equal(effectivePlacementOf("fullscreen", true), "fullscreen");
  assert.equal(effectivePlacementOf("minimized", true), "minimized");
  assert.equal(effectivePlacementOf("floating", true), "floating");
});

test("a navigation closes the drawer", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "docked" });
  send(actor, { type: "drawer.set", open: true });
  assert.equal(context(actor).drawerOpen, true);
  send(actor, { type: "navigation" });
  assert.equal(context(actor).drawerOpen, false);
});

test("leaving the dock on a wide screen closes the drawer", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "docked" });
  send(actor, { type: "drawer.set", open: true });
  send(actor, { type: "placement.set", placement: "minimized" });
  assert.equal(context(actor).drawerOpen, false);
});

test("the drawer survives a move that keeps the dock standing", () => {
  const actor = started();
  send(actor, { type: "drawer.set", open: true });
  send(actor, { type: "placement.set", placement: "docked" });
  assert.equal(context(actor).drawerOpen, true);
});

test("widening out of a narrow floating window closes the drawer", () => {
  const actor = started();
  send(actor, { type: "screen.narrowChanged", narrowScreen: true });
  send(actor, { type: "placement.set", placement: "floating" });
  send(actor, { type: "drawer.set", open: true });
  send(actor, { type: "screen.narrowChanged", narrowScreen: false });
  assert.equal(context(actor).drawerOpen, false);
});

test("fullscreen keeps the drawer when the screen widens", () => {
  const actor = started();
  send(actor, { type: "screen.narrowChanged", narrowScreen: true });
  send(actor, { type: "placement.set", placement: "fullscreen" });
  send(actor, { type: "drawer.set", open: true });
  send(actor, { type: "screen.narrowChanged", narrowScreen: false });
  assert.equal(context(actor).drawerOpen, true);
});

test("narrowing a docked panel keeps the drawer", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "docked" });
  send(actor, { type: "drawer.set", open: true });
  send(actor, { type: "screen.narrowChanged", narrowScreen: true });
  assert.equal(context(actor).drawerOpen, true);
});

test("a fit change never closes the drawer, and is remembered", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "docked" });
  send(actor, { type: "drawer.set", open: true });
  send(actor, { type: "sidebar.fitChanged", fits: true });
  assert.equal(context(actor).drawerOpen, true);
  assert.equal(context(actor).sidebarFits, true);
});

test("a tap on the page puts the floating window away", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "floating" });
  send(actor, { type: "page.pressStarted", point: pressAt(), menuStood: false });
  assert.ok(stands(actor, "floating.pressing"));
  assert.deepEqual(context(actor).tapStart, pressAt());
  send(actor, { type: "page.pressEnded", point: pressAt({ time: 1100 }), eligible: true });
  assert.equal(placement(actor), "minimized");
  assert.equal(context(actor).tapStart, null);
});

test("a tap puts away a docked window standing on a narrow screen", () => {
  const actor = started();
  send(actor, { type: "screen.narrowChanged", narrowScreen: true });
  send(actor, { type: "placement.set", placement: "docked" });
  tapOnPage(actor);
  assert.equal(placement(actor), "minimized");
});

test("a press that moves, lasts, or scrolls is not a tap", () => {
  for (const end of [{ x: 200 }, { time: 2000 }, { scrollY: 40 }]) {
    const actor = started();
    send(actor, { type: "placement.set", placement: "floating" });
    tapOnPage(actor, { end });
    assert.equal(placement(actor), "floating");
    assert.ok(stands(actor, "floating.idle"));
    assert.equal(context(actor).tapStart, null);
  }
});

test("a press ending on an ineligible target is not a tap", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "floating" });
  tapOnPage(actor, { eligible: false });
  assert.equal(placement(actor), "floating");
});

test("a press begun under a standing drawer is the drawer's, not a tap", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "floating" });
  tapOnPage(actor, { menuStood: true });
  assert.equal(placement(actor), "floating");
});

test("a cancelled press is forgotten", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "floating" });
  send(actor, { type: "page.pressStarted", point: pressAt(), menuStood: false });
  send(actor, { type: "page.pressCancelled" });
  assert.ok(stands(actor, "floating.idle"));
  send(actor, { type: "page.pressEnded", point: pressAt({ time: 1100 }), eligible: true });
  assert.equal(placement(actor), "floating");
});

test("a second press replaces the first as the press in flight", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "floating" });
  send(actor, { type: "page.pressStarted", point: pressAt({ x: 900, time: 0 }), menuStood: false });
  tapOnPage(actor);
  assert.equal(placement(actor), "minimized");
});

test("setting the placement the frame already has leaves a press in flight", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "floating" });
  send(actor, { type: "page.pressStarted", point: pressAt(), menuStood: false });
  send(actor, { type: "placement.set", placement: "floating" });
  assert.ok(stands(actor, "floating.pressing"));
  send(actor, { type: "page.pressEnded", point: pressAt({ time: 1100 }), eligible: true });
  assert.equal(placement(actor), "minimized");
});

test("leaving the placement forgets a press in flight", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "floating" });
  send(actor, { type: "page.pressStarted", point: pressAt(), menuStood: false });
  send(actor, { type: "placement.set", placement: "fullscreen" });
  send(actor, { type: "placement.set", placement: "floating" });
  send(actor, { type: "page.pressEnded", point: pressAt({ time: 1100 }), eligible: true });
  assert.equal(placement(actor), "floating");
});

test("a drag writes the window's place and ends back at idle", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "floating" });
  send(actor, { type: "window.dragStarted" });
  assert.ok(stands(actor, "floating.dragging"));
  send(actor, { type: "window.dragMoved", place: { left: 10, top: 20 } });
  assert.deepEqual(context(actor).arrangement.place, { left: 10, top: 20 });
  send(actor, { type: "window.dragStopped" });
  assert.ok(stands(actor, "floating.idle"));
  assert.deepEqual(context(actor).arrangement.place, { left: 10, top: 20 });
});

test("a drag move with no start still moves the window, as the drag callback always did", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "floating" });
  send(actor, { type: "window.dragMoved", place: { left: 30, top: 40 } });
  assert.ok(stands(actor, "floating.dragging"));
  assert.deepEqual(context(actor).arrangement.place, { left: 30, top: 40 });
});

test("a resize writes the window's place and size", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "floating" });
  send(actor, { type: "window.resizeStarted" });
  assert.ok(stands(actor, "floating.resizing"));
  send(actor, {
    type: "window.resized",
    rect: { left: 5, top: 6, width: 300, height: 400 },
  });
  assert.deepEqual(context(actor).arrangement, {
    place: { left: 5, top: 6 },
    size: { width: 300, height: 400 },
  });
  send(actor, { type: "window.resizeStopped" });
  assert.ok(stands(actor, "floating.idle"));
});

test("the dragged place survives minimising and reopening", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "floating" });
  send(actor, { type: "window.dragMoved", place: { left: 10, top: 20 } });
  send(actor, { type: "window.dragStopped" });
  send(actor, { type: "placement.set", placement: "minimized" });
  send(actor, { type: "placement.set", placement: "floating" });
  assert.deepEqual(context(actor).arrangement.place, { left: 10, top: 20 });
  assert.ok(stands(actor, "floating.idle"));
});

test("a page tap during a drag still puts the window away", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "floating" });
  send(actor, { type: "window.dragStarted" });
  tapOnPage(actor);
  assert.equal(placement(actor), "minimized");
});

test("the window takes its default size when it first stands, from the screen as it is", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "floating" });
  send(actor, { type: "viewport.changed", viewport: { width: 1200, height: 800 } });
  assert.deepEqual(context(actor).arrangement.size, { width: 384, height: 512 });
});

test("the taken size is not taken again when the viewport changes", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "floating" });
  send(actor, { type: "viewport.changed", viewport: { width: 1200, height: 800 } });
  send(actor, { type: "viewport.changed", viewport: { width: 600, height: 800 } });
  assert.deepEqual(context(actor).arrangement.size, { width: 384, height: 512 });
});

test("on a narrow screen the default size follows the narrow rule", () => {
  const actor = started();
  send(actor, { type: "screen.narrowChanged", narrowScreen: true });
  send(actor, { type: "placement.set", placement: "floating" });
  send(actor, { type: "viewport.changed", viewport: { width: 400, height: 800 } });
  assert.deepEqual(context(actor).arrangement.size, { width: 288, height: 384 });
});

test("a docked window on a narrow screen takes its size; a wide dock does not", () => {
  const actor = started();
  send(actor, { type: "placement.set", placement: "docked" });
  send(actor, { type: "viewport.changed", viewport: { width: 1200, height: 800 } });
  assert.equal(context(actor).arrangement.size, null);
  // At the crossing the window first stands, and the size
  // is taken from the screen as it is at that moment: the
  // narrow rule, not the wide one.
  send(actor, { type: "screen.narrowChanged", narrowScreen: true });
  assert.deepEqual(context(actor).arrangement.size, { width: 432, height: 576 });
});

test("a minimized window takes no size", () => {
  const actor = started();
  send(actor, { type: "viewport.changed", viewport: { width: 1200, height: 800 } });
  assert.equal(context(actor).arrangement.size, null);
});

test("the reader's stored arrangement is restored into the context", () => {
  const actor = started();
  const arrangement = {
    place: { left: 40, top: 80 },
    size: { width: 320, height: 420 },
  };
  send(actor, { type: "window.arrangementRestored", arrangement });
  assert.deepEqual(context(actor).arrangement, arrangement);
});
