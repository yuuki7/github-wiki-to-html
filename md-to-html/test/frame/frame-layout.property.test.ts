import assert from "node:assert/strict";
import { test } from "vitest";
import fc from "fast-check";
import {
  MIN_AI_PANEL_WIDTH,
  computeTargetAiPanelWidth,
  doesSidebarFit,
} from "../../lib/frame/frame-layout.ts";

// Properties of the frame's sizing judgements: a saved
// width the reader chose is kept exactly, an unsaved one
// falls back to the room beside the article and never
// below the panel's minimum, and a sidebar that fits in a
// viewport fits in any wider one.

test("a valid saved width is the target, exactly", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 1, max: 100_000 }),
      fc.integer({ min: 0, max: 10_000 }),
      fc.integer({ min: 0, max: 10_000 }),
      (saved, viewport, article) => {
        assert.equal(
          computeTargetAiPanelWidth(saved, viewport, article),
          saved,
        );
      },
    ),
  );
});

test("without a valid saved width the target is the room beside the article, floored at the minimum", () => {
  fc.assert(
    fc.property(
      fc.constantFrom(null, Number.NaN, Number.POSITIVE_INFINITY, 0, -1),
      fc.integer({ min: 0, max: 10_000 }),
      fc.integer({ min: 0, max: 10_000 }),
      (saved, viewport, article) => {
        const target = computeTargetAiPanelWidth(saved, viewport, article);
        assert.ok(target >= MIN_AI_PANEL_WIDTH);
        assert.ok(
          target === MIN_AI_PANEL_WIDTH || target === viewport - article,
        );
      },
    ),
  );
});

test("sidebar fitting is monotone in the viewport, and a panel of no width never fits", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 5000 }),
      fc.integer({ min: 0, max: 5000 }),
      fc.integer({ min: 0, max: 5000 }),
      fc.integer({ min: 0, max: 5000 }),
      (panel, viewport, wider, sidebarPlusArticle) => {
        fc.pre(wider >= viewport);
        if (doesSidebarFit(panel, viewport, sidebarPlusArticle)) {
          assert.ok(doesSidebarFit(panel, wider, sidebarPlusArticle));
        }
        assert.equal(doesSidebarFit(0, viewport, sidebarPlusArticle), false);
      },
    ),
  );
});
