import assert from "node:assert/strict";
import { test } from "vitest";
import fc from "fast-check";
import { createActor } from "xstate";
import { type FrameEvent, frameMachine, placementOf } from "../../../src/frame/frame-machine.ts";
import { standingRect } from "../../../src/frame/window-arrangement.ts";
import type { AiPlacement } from "../../../src/frame/frame-machine.ts";

// Properties of the frame machine, over generated event
// sequences: frame-machine.test.ts pins the transition
// table entry by entry; these pin what holds after every
// prefix of every sequence — the state always names one
// of the four placements, a navigation always leaves the
// drawer closed, a placement set always lands where it
// aimed, and the window, read at the last viewport it was
// told of, always stands inside that viewport.

const placements: readonly AiPlacement[] = ["minimized", "docked", "floating", "fullscreen"];

const pointArb = fc.record({
  x: fc.integer({ min: -100, max: 3000 }),
  y: fc.integer({ min: -100, max: 3000 }),
  scrollY: fc.integer({ min: 0, max: 5000 }),
  time: fc.integer({ min: 0, max: 1_000_000 }),
});

const eventArb: fc.Arbitrary<FrameEvent> = fc.oneof(
  fc.record({
    type: fc.constant("placement.set" as const),
    placement: fc.constantFrom(...placements),
  }),
  fc.constant({ type: "placement.toggle" } as FrameEvent),
  fc.record({ type: fc.constant("drawer.set" as const), open: fc.boolean() }),
  fc.constant({ type: "navigation" } as FrameEvent),
  fc.record({
    type: fc.constant("screen.narrowChanged" as const),
    narrowScreen: fc.boolean(),
  }),
  fc.record({ type: fc.constant("sidebar.fitChanged" as const), fits: fc.boolean() }),
  fc.record({
    type: fc.constant("viewport.changed" as const),
    viewport: fc.record({
      width: fc.integer({ min: 100, max: 4000 }),
      height: fc.integer({ min: 100, max: 4000 }),
    }),
  }),
  fc.record({
    type: fc.constant("page.pressStarted" as const),
    point: pointArb,
    menuStood: fc.boolean(),
  }),
  fc.record({
    type: fc.constant("page.pressEnded" as const),
    point: pointArb,
    eligible: fc.boolean(),
  }),
  fc.constant({ type: "page.pressCancelled" } as FrameEvent),
  fc.constant({ type: "window.dragStarted" } as FrameEvent),
  fc.record({
    type: fc.constant("window.dragMoved" as const),
    place: fc.record({
      left: fc.integer({ min: -1000, max: 4000 }),
      top: fc.integer({ min: -1000, max: 4000 }),
    }),
  }),
  fc.constant({ type: "window.dragStopped" } as FrameEvent),
  fc.constant({ type: "window.resizeStarted" } as FrameEvent),
  fc.record({
    type: fc.constant("window.resized" as const),
    rect: fc.record({
      left: fc.integer({ min: -1000, max: 4000 }),
      top: fc.integer({ min: -1000, max: 4000 }),
      width: fc.integer({ min: 10, max: 4000 }),
      height: fc.integer({ min: 10, max: 4000 }),
    }),
  }),
  fc.constant({ type: "window.resizeStopped" } as FrameEvent),
);

test("after any event sequence, the state names a placement and the window stands in its viewport", () => {
  fc.assert(
    fc.property(fc.array(eventArb, { minLength: 1, maxLength: 40 }), (events) => {
      const actor = createActor(frameMachine);
      actor.start();
      try {
        for (const event of events) {
          actor.send(event);
          const snapshot = actor.getSnapshot();
          assert.ok(
            placements.includes(placementOf(snapshot.value)),
            `placement after ${event.type}`,
          );
          if (event.type === "navigation") {
            assert.equal(snapshot.context.drawerOpen, false);
          }
          if (event.type === "placement.set") {
            assert.equal(placementOf(snapshot.value), event.placement);
          }
          const { arrangement, viewport, narrowScreen } = snapshot.context;
          if (viewport !== null) {
            const rect = standingRect(
              arrangement,
              viewport,
              narrowScreen ? "narrow" : "wide",
              false,
            );
            assert.ok(rect.width <= viewport.width, `width after ${event.type}`);
            assert.ok(rect.height <= viewport.height, `height after ${event.type}`);
            assert.ok(rect.left >= 0 && rect.left + rect.width <= viewport.width);
            assert.ok(rect.top >= 0 && rect.top + rect.height <= viewport.height);
          }
        }
      } finally {
        actor.stop();
      }
    }),
  );
});

test("a toggle from minimized opens the window, and toggling an open window closes it", () => {
  fc.assert(
    fc.property(
      fc.boolean(),
      fc.constantFrom("docked", "floating", "fullscreen"),
      (narrowScreen, open) => {
        const actor = createActor(frameMachine);
        actor.start();
        try {
          actor.send({ type: "screen.narrowChanged", narrowScreen });
          actor.send({ type: "placement.toggle" });
          assert.equal(
            placementOf(actor.getSnapshot().value),
            narrowScreen ? "floating" : "docked",
          );
          actor.send({ type: "placement.set", placement: open });
          actor.send({ type: "placement.toggle" });
          assert.equal(placementOf(actor.getSnapshot().value), "minimized");
        } finally {
          actor.stop();
        }
      },
    ),
  );
});
