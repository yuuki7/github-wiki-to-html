import assert from "node:assert/strict";
import { test } from "vitest";
import {
  cornerPlace,
  dragWindow,
  emptyArrangement,
  standingRect,
  takeSize,
} from "../../../src/frame/window-arrangement.ts";

// The window's place: the corner it stands at while the
// reader has not written a place, and the keeping of a
// written place across the screen's changes.

test("cornerPlace holds the window at the screen's corner, at its own size", () => {
  assert.deepEqual(cornerPlace({ width: 1440, height: 900 }, { width: 281, height: 375 }, false), {
    left: 1135,
    top: 501,
  });
  assert.deepEqual(cornerPlace({ width: 1440, height: 900 }, { width: 281, height: 375 }, true), {
    left: 24,
    top: 501,
  });
  assert.deepEqual(cornerPlace({ width: 390, height: 844 }, { width: 281, height: 375 }, false), {
    left: 85,
    top: 445,
  });
});

test("cornerPlace does not fit the window to the screen", () => {
  // A window wider than the screen: the corner's reading
  // runs past the left edge. Drawing it back inside is
  // fitRect's work, not the corner's.
  assert.deepEqual(cornerPlace({ width: 390, height: 844 }, { width: 486, height: 648 }, false), {
    left: -120,
    top: 172,
  });
});

test("the corner's margin is the same on either kind of screen", () => {
  // Place unwritten: the corner's margin, read through standingRect, is the
  // same at 767 narrow and 768 wide as on either kind. (The size was taken
  // at 800 narrow, past the breakpoint: kind is given, not derived.)
  const taken = takeSize(emptyArrangement, { width: 800, height: 900 }, "narrow");
  for (const [screen, kind] of [
    [{ width: 800, height: 900 }, "narrow"],
    [{ width: 767, height: 900 }, "narrow"],
    [{ width: 768, height: 900 }, "wide"],
    [{ width: 1440, height: 900 }, "wide"],
  ] as const) {
    const rect = standingRect(taken, screen, kind, false);
    assert.equal(screen.width - (rect.left + rect.width), 24);
    assert.equal(screen.height - (rect.top + rect.height), 24);
  }
});

test("an unwritten place follows the corner as the screen widens, through the crossing", () => {
  const taken = takeSize(emptyArrangement, { width: 800, height: 900 }, "narrow");
  assert.deepEqual(standingRect(taken, { width: 800, height: 900 }, "narrow", false), {
    left: 290,
    top: 228,
    width: 486,
    height: 648,
  });
  assert.deepEqual(standingRect(taken, { width: 900, height: 900 }, "narrow", false), {
    left: 390,
    top: 228,
    width: 486,
    height: 648,
  });
  // The narrow widths above pass the breakpoint: kind is given to the
  // reading, not derived from the width.
  assert.deepEqual(standingRect(taken, { width: 768, height: 900 }, "wide", false), {
    left: 258,
    top: 228,
    width: 486,
    height: 648,
  });
  assert.deepEqual(standingRect(taken, { width: 1440, height: 900 }, "wide", false), {
    left: 930,
    top: 228,
    width: 486,
    height: 648,
  });
  assert.deepEqual(standingRect(taken, { width: 800, height: 900 }, "narrow", false), {
    left: 290,
    top: 228,
    width: 486,
    height: 648,
  });
});

test("an unwritten place stands at the left corner in a right-to-left language", () => {
  const taken = takeSize(emptyArrangement, { width: 800, height: 900 }, "narrow");
  assert.deepEqual(standingRect(taken, { width: 1440, height: 900 }, "wide", true), {
    left: 24,
    top: 228,
    width: 486,
    height: 648,
  });
});

test("a dragged place does not move at the crossing, in either direction", () => {
  const onNarrow = dragWindow(takeSize(emptyArrangement, { width: 390, height: 844 }, "narrow"), {
    left: 50,
    top: 100,
  });
  // Widening does not throw it to the wide corner: it
  // stands where the reader put it.
  assert.deepEqual(standingRect(onNarrow, { width: 1440, height: 900 }, "wide", false), {
    left: 50,
    top: 100,
    width: 281,
    height: 375,
  });
  const onWide = dragWindow(takeSize(emptyArrangement, { width: 1440, height: 900 }, "wide"), {
    left: 400,
    top: 200,
  });
  assert.deepEqual(standingRect(onWide, { width: 800, height: 900 }, "narrow", false), {
    left: 400,
    top: 200,
    width: 384,
    height: 512,
  });
});

test("a dragged place survives the round trip exactly, in both directions", () => {
  const dragged = dragWindow(takeSize(emptyArrangement, { width: 1440, height: 900 }, "wide"), {
    left: 100,
    top: 50,
  });
  standingRect(dragged, { width: 390, height: 844 }, "narrow", false);
  assert.deepEqual(standingRect(dragged, { width: 1440, height: 900 }, "wide", false), {
    left: 100,
    top: 50,
    width: 384,
    height: 512,
  });
  const draggedNarrow = dragWindow(
    takeSize(emptyArrangement, { width: 390, height: 844 }, "narrow"),
    { left: 50, top: 100 },
  );
  standingRect(draggedNarrow, { width: 1440, height: 900 }, "wide", false);
  assert.deepEqual(standingRect(draggedNarrow, { width: 390, height: 844 }, "narrow", false), {
    left: 50,
    top: 100,
    width: 281,
    height: 375,
  });
});

test("a dragged place past a smaller screen's edge is fitted for standing, and kept", () => {
  const dragged = dragWindow(takeSize(emptyArrangement, { width: 1440, height: 900 }, "wide"), {
    left: 1000,
    top: 388,
  });
  assert.deepEqual(standingRect(dragged, { width: 390, height: 844 }, "narrow", false), {
    left: 6,
    top: 332,
    width: 384,
    height: 512,
  });
  assert.deepEqual(dragged.place, { left: 1000, top: 388 });
  assert.deepEqual(standingRect(dragged, { width: 1440, height: 900 }, "wide", false), {
    left: 1000,
    top: 388,
    width: 384,
    height: 512,
  });
});

test("a browser resize within a kind leaves a dragged place alone", () => {
  const dragged = dragWindow(takeSize(emptyArrangement, { width: 1440, height: 900 }, "wide"), {
    left: 100,
    top: 50,
  });
  assert.deepEqual(standingRect(dragged, { width: 1200, height: 800 }, "wide", false), {
    left: 100,
    top: 50,
    width: 384,
    height: 512,
  });
});
