import assert from "node:assert/strict";
import { test } from "vitest";
import fc from "fast-check";
import {
  type WindowArrangement,
  type WindowRect,
  cornerPlace,
  defaultSize,
  dragWindow,
  fitRect,
  resizeWindow,
  standingRect,
  takeSize,
} from "../../../src/frame/window-arrangement.ts";

// Properties of the window arrangement, over generated
// inputs: the example tests pin the readings that matter;
// these pin the model's invariants for every input — a
// fitted window is never nowhere, a written place or size
// is kept exactly, and no writer writes into its input.

const screen = fc.record({
  width: fc.integer({ min: 100, max: 4000 }),
  height: fc.integer({ min: 100, max: 4000 }),
});

const rect = fc.record({
  left: fc.integer({ min: -500, max: 4500 }),
  top: fc.integer({ min: -500, max: 4500 }),
  width: fc.integer({ min: 1, max: 4500 }),
  height: fc.integer({ min: 1, max: 4500 }),
});

const kind = fc.constantFrom("wide" as const, "narrow" as const);

test("a fitted rect stands inside its screen, at no more than the screen's size", () => {
  fc.assert(
    fc.property(rect, screen, (r, s) => {
      const fitted = fitRect(r, s);
      assert.ok(fitted.width <= s.width && fitted.height <= s.height);
      assert.ok(fitted.left >= 0 && fitted.top >= 0);
      assert.ok(fitted.left + fitted.width <= s.width);
      assert.ok(fitted.top + fitted.height <= s.height);
      // Fitting a fitted rect changes nothing.
      assert.deepEqual(fitRect(fitted, s), fitted);
    }),
  );
});

test("a standing rect stands inside its screen, whatever the arrangement", () => {
  fc.assert(
    fc.property(
      fc.record({
        place: fc.option(
          fc.record({
            left: fc.integer({ min: -500, max: 4500 }),
            top: fc.integer({ min: -500, max: 4500 }),
          }),
          { nil: null },
        ),
        size: fc.option(
          fc.record({
            width: fc.integer({ min: 1, max: 4500 }),
            height: fc.integer({ min: 1, max: 4500 }),
          }),
          { nil: null },
        ),
      }),
      screen,
      kind,
      fc.boolean(),
      (arrangement, s, k, rtl) => {
        const stood = standingRect(arrangement, s, k, rtl);
        assert.ok(stood.left >= 0 && stood.top >= 0);
        assert.ok(stood.left + stood.width <= s.width);
        assert.ok(stood.top + stood.height <= s.height);
      },
    ),
  );
});

test("a written place and size that fit are stood exactly as written", () => {
  fc.assert(
    fc.property(screen, (s) => {
      const arrangement: WindowArrangement = {
        place: { left: 10, top: 20 },
        size: { width: 50, height: 60 },
      };
      fc.pre(s.width >= 60 && s.height >= 80);
      assert.deepEqual(standingRect(arrangement, s, "wide", false), {
        left: 10,
        top: 20,
        width: 50,
        height: 60,
      });
    }),
  );
});

test("the corner place holds the window a margin in from the corner", () => {
  fc.assert(
    fc.property(
      screen,
      fc.record({
        width: fc.integer({ min: 1, max: 500 }),
        height: fc.integer({ min: 1, max: 500 }),
      }),
      fc.boolean(),
      (s, size, rtl) => {
        const place = cornerPlace(s, size, rtl);
        assert.equal(place.top + size.height + 24, s.height);
        if (rtl) {
          assert.equal(place.left, 24);
        } else {
          assert.equal(place.left + size.width + 24, s.width);
        }
      },
    ),
  );
});

test("the default size keeps the three-to-four ratio and the screen's shares", () => {
  fc.assert(
    fc.property(screen, kind, (s, k) => {
      const size = defaultSize(s, k);
      assert.ok(size.width > 0 && size.height > 0);
      assert.ok(size.width <= s.width - 48);
      assert.ok(size.height <= Math.round(s.height * 0.72) + 1);
      if (k === "wide") {
        assert.ok(size.width <= 384);
      }
      // The ratio, up to the two roundings.
      assert.ok(Math.abs(size.width * 4 - size.height * 3) <= 4);
    }),
  );
});

test("taking the size keeps a taken size, and the writers never write into their input", () => {
  fc.assert(
    fc.property(
      fc.record({
        width: fc.integer({ min: 1, max: 2000 }),
        height: fc.integer({ min: 1, max: 2000 }),
      }),
      screen,
      kind,
      (size, s, k) => {
        const taken: WindowArrangement = { place: null, size };
        assert.equal(takeSize(taken, s, k), taken);

        const frozen = Object.freeze({
          place: Object.freeze({ left: 1, top: 2 }),
          size: Object.freeze({ width: 3, height: 4 }),
        }) as WindowArrangement;
        const dragged = dragWindow(frozen, { left: 9, top: 9 });
        assert.deepEqual(dragged.place, { left: 9, top: 9 });
        assert.deepEqual(dragged.size, { width: 3, height: 4 });
        const newRect: WindowRect = { left: 5, top: 6, width: 7, height: 8 };
        assert.deepEqual(resizeWindow(frozen, newRect), {
          place: { left: 5, top: 6 },
          size: { width: 7, height: 8 },
        });
        assert.deepEqual(frozen.place, { left: 1, top: 2 });
      },
    ),
  );
});
