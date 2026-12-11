import { type Locator, type Page, expect, test } from "@playwright/test";

// The floating AI window's behaviour in a real browser.
// The arithmetic is pinned by the unit tests in
// test/unit/frame/window-arrangement-place.test.ts (and its siblings); what is
// pinned here is the behaviour those tests cannot see:
// a window dragged by hand, a screen dragged through
// the crossing of its kinds, a window that must never
// be stranded where no control can reach it.

const articlePath = "/LilyPond-sheet-music";

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const boxOf = async (aiWindow: Locator): Promise<Box> => {
  const box = await aiWindow.boundingBox();
  if (box === null) {
    throw new Error("the window has no box");
  }
  return box;
};

const openWindow = async (page: Page): Promise<Locator> => {
  await page.goto(articlePath);
  await page.click('button[aria-label="AI"]');
  const aiWindow = page.locator("[data-ai-frame] > div");
  await aiWindow.waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  return aiWindow;
};

// Drag the window by an empty part of it — the middle
// of the conversation's ground — to the place given.
const dragWindowTo = async (page: Page, aiWindow: Locator, left: number, top: number) => {
  const box = await boxOf(aiWindow);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.35);
  await page.mouse.down();
  await page.mouse.move(left + box.width / 2, top + box.height * 0.35, {
    steps: 12,
  });
  await page.mouse.up();
  await page.waitForTimeout(300);
};

const near = (a: number, b: number, by = 3) => Math.abs(a - b) <= by;

test("an untouched window follows the corner as the browser widens through the crossing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 900 });
  const aiWindow = await openWindow(page);
  const born = await boxOf(aiWindow);
  expect(near(born.x + born.width, 700 - 24)).toBe(true);
  expect(near(born.y + born.height, 900 - 24)).toBe(true);

  // Through the crossing, step by step: the corner of
  // the screen it ends on, at the size it was born with.
  // The corner's margin is one margin on either kind:
  // the gaps from the right and bottom edges are the
  // same before the crossing and after it.
  for (const width of [750, 768, 1100, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(300);
    const box = await boxOf(aiWindow);
    expect(near(box.width, born.width)).toBe(true);
    expect(near(box.height, born.height)).toBe(true);
    expect(near(box.x + box.width, width - 24)).toBe(true);
    expect(near(box.y + box.height, 900 - 24)).toBe(true);
  }

  // And back: the narrow corner again, exactly.
  await page.setViewportSize({ width: 700, height: 900 });
  await page.waitForTimeout(300);
  const back = await boxOf(aiWindow);
  expect(near(back.x, born.x)).toBe(true);
  expect(near(back.y, born.y)).toBe(true);
  expect(near(back.width, born.width)).toBe(true);
  expect(near(back.height, born.height)).toBe(true);
});

test("a window dragged to the middle does not jump at the crossing, in either direction", async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 900 });
  const aiWindow = await openWindow(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(300);
  await dragWindowTo(page, aiWindow, 400, 150);
  const dragged = await boxOf(aiWindow);
  expect(near(dragged.x, 400)).toBe(true);
  expect(near(dragged.y, 150)).toBe(true);

  // Narrowing: the window is fitted where it stands —
  // its left edge drawn back only as far as the screen
  // forces — and not thrown to the narrow corner.
  await page.setViewportSize({ width: 700, height: 900 });
  await page.waitForTimeout(300);
  const narrowed = await boxOf(aiWindow);
  expect(near(narrowed.x, 700 - dragged.width)).toBe(true);
  expect(near(narrowed.y, dragged.y)).toBe(true);
  expect(near(narrowed.width, dragged.width)).toBe(true);
  expect(near(narrowed.height, dragged.height)).toBe(true);

  // Widening back: the dragged place, exactly.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(300);
  const back = await boxOf(aiWindow);
  expect(near(back.x, dragged.x)).toBe(true);
  expect(near(back.y, dragged.y)).toBe(true);
  expect(near(back.width, dragged.width)).toBe(true);
  expect(near(back.height, dragged.height)).toBe(true);
});

test("a window dragged on a narrow screen is not snapped to the corner when the screen widens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const aiWindow = await openWindow(page);
  await dragWindowTo(page, aiWindow, 40, 80);
  const dragged = await boxOf(aiWindow);
  expect(near(dragged.x, 40)).toBe(true);
  expect(near(dragged.y, 80)).toBe(true);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(300);
  const widened = await boxOf(aiWindow);
  expect(near(widened.x, dragged.x)).toBe(true);
  expect(near(widened.y, dragged.y)).toBe(true);
  expect(near(widened.width, dragged.width)).toBe(true);
  expect(near(widened.height, dragged.height)).toBe(true);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const back = await boxOf(aiWindow);
  expect(near(back.x, dragged.x)).toBe(true);
  expect(near(back.y, dragged.y)).toBe(true);
});

test("the default size keeps to a share of the screen, on screens only a little narrow or a little short", async ({
  page,
}) => {
  // Narrow, and not tall: the ratio alone would cover
  // nearly the whole height.
  await page.setViewportSize({ width: 700, height: 700 });
  let aiWindow = await openWindow(page);
  let box = await boxOf(aiWindow);
  expect(near(box.width, 378)).toBe(true);
  expect(near(box.height, 504)).toBe(true);
  expect(box.width <= 700 * 0.73).toBe(true);
  expect(box.height <= 700 * 0.73).toBe(true);

  await page.setViewportSize({ width: 800, height: 900 });
  await page.waitForTimeout(300);
  box = await boxOf(aiWindow);
  // The size was taken at the first screen: it does not
  // grow into the second screen's default.
  expect(near(box.width, 378)).toBe(true);
  expect(near(box.height, 504)).toBe(true);

  // Wide but short, floated from the dock. A fresh context: the
  // arrangement is kept for the reader, so a second page in the same
  // context would inherit the first one's taken size.
  const browser = page.context().browser();
  if (browser === null) {
    throw new Error("the test has no browser");
  }
  const context2 = await browser.newContext();
  const page2 = await context2.newPage();
  await page2.setViewportSize({ width: 1440, height: 500 });
  await page2.goto(articlePath);
  await page2.click('button[aria-label="AI"]');
  await page2.waitForSelector("[data-ai-panel]", { state: "visible" });
  await page2.click('[data-ai-panel] button[aria-label="Float"]');
  aiWindow = page2.locator("[data-ai-frame] > div");
  await aiWindow.waitFor({ state: "visible" });
  await page2.waitForTimeout(400);
  box = await boxOf(aiWindow);
  expect(near(box.width, 270)).toBe(true);
  expect(near(box.height, 360)).toBe(true);
  expect(box.height <= 500 * 0.73).toBe(true);
  await context2.close();
});

test("the window is never stranded outside the screen, over a sweep of sizes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const aiWindow = await openWindow(page);
  await dragWindowTo(page, aiWindow, 50, 100);
  for (const [width, height] of [
    [1440, 900],
    [500, 700],
    [768, 600],
    [390, 844],
    [1200, 500],
    [800, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    const box = await boxOf(aiWindow);
    expect(box.x >= -1).toBe(true);
    expect(box.y >= -1).toBe(true);
    expect(box.x + box.width <= width + 1).toBe(true);
    expect(box.y + box.height <= height + 1).toBe(true);
  }
});

test("a docked box stands as the window on a narrow screen, and docks again when the screen widens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(articlePath);
  await page.click('button[aria-label="AI"]');
  const panel = page.locator("[data-ai-panel]");
  await panel.waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  await page.setViewportSize({ width: 500, height: 900 });
  await page.waitForTimeout(400);
  // Not the full screen: the floating window, standing
  // over the page, which keeps its own layout — the page's
  // header stands, and no panel stands in the layout.
  await expect(page.locator("[data-ai-frame] > div")).toBeVisible();
  await expect(page.locator("header").first()).toBeVisible();
  await expect(panel).toBeHidden();
  await expect(page.locator("[data-separator]")).toBeHidden();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(400);
  await expect(panel).toBeVisible();
  await expect(page.locator("[data-separator]")).toBeVisible();
});

test("the sidebar stands again when the docked panel is drawn narrow enough to leave it room", async ({
  page,
}) => {
  await page.setViewportSize({ width: 2000, height: 1000 });
  await page.goto(articlePath);
  await page.click('button[aria-label="AI"]');
  const panel = page.locator("[data-ai-panel]");
  await panel.waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  const sidebar = page.locator("aside").first();
  // At the stylesheet's own width the panel takes all
  // the screen the article leaves: no room for the
  // sidebar, and it stays folded.
  await expect(sidebar).toBeHidden();
  // The article stands against the panel: the gap
  // between the article's edge and the panel is the
  // page's own gap, and narrowing the panel moves the
  // article with it, the gap unchanged — the space the
  // panel gives up gathers at the page's far edge.
  const article = page.locator("main");
  const articleBefore = await article.boundingBox();
  const panelBefore = await panel.boundingBox();
  if (articleBefore === null || panelBefore === null) {
    throw new Error("the article or the panel has no box");
  }
  const gapBefore = panelBefore.x - (articleBefore.x + articleBefore.width);

  // Draw the panel narrow — drag its divider toward the
  // screen's edge — and the sidebar stands again beside
  // the article.
  const divider = page.locator("[data-separator]");
  const dividerBox = await divider.boundingBox();
  if (dividerBox === null) {
    throw new Error("the divider has no box");
  }
  const grabY = Math.min(dividerBox.y + dividerBox.height / 2, 400);
  await page.mouse.move(dividerBox.x + dividerBox.width / 2, grabY);
  await page.mouse.down();
  await page.mouse.move(dividerBox.x + dividerBox.width / 2 + 800, grabY, {
    steps: 12,
  });
  await page.mouse.up();
  await page.waitForTimeout(400);
  await expect(sidebar).toBeVisible();
  const articleAfter = await article.boundingBox();
  const panelAfter = await panel.boundingBox();
  if (articleAfter === null || panelAfter === null) {
    throw new Error("the article or the panel has no box");
  }
  const gapAfter = panelAfter.x - (articleAfter.x + articleAfter.width);
  expect(Math.abs(gapAfter - gapBefore)).toBeLessThanOrEqual(3);
  expect(articleAfter.x).toBeGreaterThan(articleBefore.x + 100);

  // Widen the panel again, and the sidebar folds away.
  const dividerBox2 = await divider.boundingBox();
  if (dividerBox2 === null) {
    throw new Error("the divider has no box");
  }
  const grabY2 = Math.min(dividerBox2.y + dividerBox2.height / 2, 400);
  await page.mouse.move(dividerBox2.x + dividerBox2.width / 2, grabY2);
  await page.mouse.down();
  await page.mouse.move(dividerBox2.x + dividerBox2.width / 2 - 800, grabY2, {
    steps: 12,
  });
  await page.mouse.up();
  await page.waitForTimeout(400);
  await expect(sidebar).toBeHidden();
});

test("minimising and reopening keeps the dragged place", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const aiWindow = await openWindow(page);
  await dragWindowTo(page, aiWindow, 40, 80);
  const dragged = await boxOf(aiWindow);
  await page.click('[data-ai-frame] > div button[aria-label="Minimize"]');
  await aiWindow.waitFor({ state: "hidden" });
  await page.click('button[aria-label="AI"]');
  await aiWindow.waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  const reopened = await boxOf(aiWindow);
  expect(near(reopened.x, dragged.x)).toBe(true);
  expect(near(reopened.y, dragged.y)).toBe(true);
  expect(near(reopened.width, dragged.width)).toBe(true);
  expect(near(reopened.height, dragged.height)).toBe(true);
});

test("the window's place and size survive a reload", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const aiWindow = await openWindow(page);
  await dragWindowTo(page, aiWindow, 40, 80);
  const dragged = await boxOf(aiWindow);

  // The arrangement is the reader's, so a new document keeps it.
  await page.reload();
  await page.click('button[aria-label="AI"]');
  const reopened = page.locator("[data-ai-frame] > div");
  await reopened.waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  const kept = await boxOf(reopened);
  expect(near(kept.x, dragged.x)).toBe(true);
  expect(near(kept.y, dragged.y)).toBe(true);
  expect(near(kept.width, dragged.width)).toBe(true);
  expect(near(kept.height, dragged.height)).toBe(true);
});
