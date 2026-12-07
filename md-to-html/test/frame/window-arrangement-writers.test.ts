import assert from "node:assert/strict";
import { test } from "vitest";
import {
  dragWindow,
  emptyArrangement,
  fitRect,
  isTap,
  resizeWindow,
  standingRect,
  takeSize,
  type WindowArrangement,
} from "../../lib/frame/window-arrangement.ts";

// The arrangement's writers — dragging, resizing, and
// the fitting that is a reading, never a write.

test("dragWindow writes the place and leaves the size unwritten", () => {
  const dragged = dragWindow(emptyArrangement, { left: 10, top: 20 });
  assert.deepEqual(dragged, { place: { left: 10, top: 20 }, size: null });
  // Standing, the size is still the screen's default;
  // the place is the reader's.
  assert.deepEqual(
    standingRect(dragged, { width: 1440, height: 900 }, "wide", false),
    {
      left: 10,
      top: 20,
      width: 384,
      height: 512,
    },
  );
});

test("resizeWindow writes the one size and the place it ends at", () => {
  const taken = takeSize(
    emptyArrangement,
    { width: 1440, height: 900 },
    "wide",
  );
  const resized = resizeWindow(taken, {
    left: 200,
    top: 150,
    width: 400,
    height: 300,
  });
  assert.deepEqual(
    standingRect(resized, { width: 1440, height: 900 }, "wide", false),
    {
      left: 200,
      top: 150,
      width: 400,
      height: 300,
    },
  );
  // The size is the one size, and the place the one
  // place: the narrow screen stands at them too.
  assert.deepEqual(
    standingRect(resized, { width: 800, height: 900 }, "narrow", false),
    {
      left: 200,
      top: 150,
      width: 400,
      height: 300,
    },
  );
});

test("resizeWindow on an untouched arrangement writes both parts", () => {
  const resized = resizeWindow(emptyArrangement, {
    left: 5,
    top: 6,
    width: 300,
    height: 200,
  });
  assert.deepEqual(resized, {
    place: { left: 5, top: 6 },
    size: { width: 300, height: 200 },
  });
});

test("fitRect cuts an oversized window down and draws a stray one back inside", () => {
  assert.deepEqual(
    fitRect(
      { left: -50, top: 950, width: 500, height: 400 },
      { width: 1000, height: 900 },
    ),
    { left: 0, top: 500, width: 500, height: 400 },
  );
  assert.deepEqual(
    fitRect(
      { left: 0, top: 0, width: 1200, height: 1000 },
      { width: 1000, height: 900 },
    ),
    { left: 0, top: 0, width: 1000, height: 900 },
  );
});

test("fitRect leaves a rect already inside the screen exactly as it is", () => {
  const rect = { left: 100, top: 100, width: 200, height: 150 };
  assert.deepEqual(fitRect(rect, { width: 1000, height: 900 }), rect);
  // A rect flush with the far edges is inside, too.
  assert.deepEqual(
    fitRect(
      { left: 800, top: 750, width: 200, height: 150 },
      { width: 1000, height: 900 },
    ),
    { left: 800, top: 750, width: 200, height: 150 },
  );
});

test("the writers never mutate the arrangement they are given", () => {
  const taken = takeSize(
    emptyArrangement,
    { width: 800, height: 900 },
    "narrow",
  );
  const snapshot: WindowArrangement = JSON.parse(JSON.stringify(taken));
  dragWindow(taken, { left: 1, top: 2 });
  resizeWindow(taken, { left: 1, top: 2, width: 3, height: 4 });
  standingRect(taken, { width: 390, height: 844 }, "narrow", false);
  standingRect(taken, { width: 1440, height: 900 }, "wide", false);
  assert.deepEqual(taken, snapshot);
  assert.deepEqual(emptyArrangement, { place: null, size: null });
});

test("isTap accepts a quick, stationary, unscrolled press", () => {
  const start = { x: 100, y: 200, scrollY: 0, time: 1000 };
  assert.equal(isTap(start, { x: 105, y: 195, scrollY: 0, time: 1300 }), true);
  // The boundaries themselves still count: exactly the
  // maximum distance, and exactly the maximum duration.
  assert.equal(isTap(start, { x: 110, y: 210, scrollY: 0, time: 1500 }), true);
});

test("isTap rejects a moved, slow, or scrolled press", () => {
  const start = { x: 100, y: 200, scrollY: 0, time: 1000 };
  assert.equal(isTap(start, { x: 111, y: 200, scrollY: 0, time: 1100 }), false);
  assert.equal(isTap(start, { x: 100, y: 189, scrollY: 0, time: 1100 }), false);
  assert.equal(isTap(start, { x: 100, y: 200, scrollY: 0, time: 1501 }), false);
  assert.equal(
    isTap(start, { x: 100, y: 200, scrollY: 40, time: 1100 }),
    false,
  );
});
