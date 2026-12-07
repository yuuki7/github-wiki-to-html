import assert from "node:assert/strict";
import { test } from "vitest";
import {
  defaultSize,
  emptyArrangement,
  standingRect,
  takeSize,
} from "../../lib/frame/window-arrangement.ts";

// The window's size: the default the screen gives it, and
// the taking of that size into the arrangement, once.

test("defaultSize keeps the 3:4 ratio, the width the anchor", () => {
  assert.deepEqual(defaultSize({ width: 1440, height: 900 }, "wide"), {
    width: 384,
    height: 512,
  });
  // A bigger wide screen does not make a bigger window.
  assert.deepEqual(defaultSize({ width: 2560, height: 1440 }, "wide"), {
    width: 384,
    height: 512,
  });
  // A narrow screen: the width is 72% of the screen, the
  // height follows it by the ratio.
  assert.deepEqual(defaultSize({ width: 390, height: 844 }, "narrow"), {
    width: 281,
    height: 375,
  });
  // A tall thin browser window does not make a tall thin
  // window: the ratio holds.
  assert.deepEqual(defaultSize({ width: 500, height: 1200 }, "narrow"), {
    width: 360,
    height: 480,
  });
  assert.deepEqual(defaultSize({ width: 320, height: 568 }, "narrow"), {
    width: 230,
    height: 307,
  });
});

test("defaultSize keeps to a share of the screen in each direction", () => {
  // A screen only a little narrow: the ratio alone
  // would give a window covering nearly the whole
  // height. The height's share binds, and the width
  // follows it back.
  assert.deepEqual(defaultSize({ width: 950, height: 700 }, "narrow"), {
    width: 378,
    height: 504,
  });
  assert.deepEqual(defaultSize({ width: 800, height: 900 }, "narrow"), {
    width: 486,
    height: 648,
  });
  // A wide but short screen: the same bound.
  assert.deepEqual(defaultSize({ width: 1440, height: 500 }, "wide"), {
    width: 270,
    height: 360,
  });
});

test("defaultSize at the breakpoint and on very small screens", () => {
  // The first wide width: the wide anchor applies in full.
  assert.deepEqual(defaultSize({ width: 961, height: 900 }, "wide"), {
    width: 384,
    height: 512,
  });
  // A small narrow screen where neither share binds after
  // the ratio: the width's share leads.
  assert.deepEqual(defaultSize({ width: 300, height: 400 }, "narrow"), {
    width: 216,
    height: 288,
  });
  // A screen smaller than the margins leave room for in
  // the ratio's direction: the height's share binds and
  // the width follows it back, the ratio kept.
  assert.deepEqual(defaultSize({ width: 200, height: 200 }, "narrow"), {
    width: 108,
    height: 144,
  });
});

test("defaultSize never passes its shares, over a sweep of screens", () => {
  for (const kind of ["wide", "narrow"] as const) {
    // A wide screen is wide: its widths start past the
    // breakpoint. A narrow screen's start at a phone's.
    const firstWidth = kind === "wide" ? 961 : 300;
    for (let width = firstWidth; width <= 2600; width += 137) {
      for (let height = 400; height <= 1600; height += 149) {
        const size = defaultSize({ width, height }, kind);
        assert.ok(
          size.width <= width * 0.73,
          `${kind} ${width}x${height}: width ${size.width}`,
        );
        assert.ok(
          size.height <= height * 0.73,
          `${kind} ${width}x${height}: height ${size.height}`,
        );
        assert.ok(size.width > 0 && size.height > 0);
        // The ratio, within the rounding of the anchors.
        assert.ok(
          Math.abs(size.width / size.height - 0.75) < 0.02,
          `${kind} ${width}x${height}: ratio ${size.width}/${size.height}`,
        );
      }
    }
  }
});

test("takeSize writes the size once, from the screen it stands on", () => {
  const taken = takeSize(
    emptyArrangement,
    { width: 800, height: 900 },
    "narrow",
  );
  assert.deepEqual(taken.size, { width: 486, height: 648 });
  // Taken is taken: no later screen, of either kind,
  // writes it again.
  assert.equal(takeSize(taken, { width: 1440, height: 900 }, "wide"), taken);
  assert.equal(takeSize(taken, { width: 500, height: 700 }, "narrow"), taken);
});

test("a size taken on one kind of screen is the size on the other", () => {
  const taken = takeSize(
    emptyArrangement,
    { width: 800, height: 900 },
    "narrow",
  );
  const onWide = standingRect(
    taken,
    { width: 1440, height: 900 },
    "wide",
    false,
  );
  assert.equal(onWide.width, 486);
  assert.equal(onWide.height, 648);
  const onNarrow = standingRect(
    taken,
    { width: 390, height: 844 },
    "narrow",
    false,
  );
  // Fitted to the smaller screen for standing, but the
  // arrangement's size is untouched by the reading.
  assert.equal(onNarrow.width, 390);
  assert.deepEqual(taken.size, { width: 486, height: 648 });
});
