import { expect, test } from "@playwright/test";
import { computed, near, rgbOf } from "./layout-helpers";

// The design's defaults, pinned: the root type is the
// browser's own 16px in Tailwind's default stack, and the
// article body is the typography plugin's prose, at the
// plugin's own scale. These numbers are the plugin's
// published defaults, not the site's inventions — a
// change to them here means the design moved.

test("the root type is 16px in the default stack, at a 1.5 line height", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/Wikinder");
  const root = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return {
      fontSize: style.fontSize,
      fontFamily: style.fontFamily,
      lineHeight: style.lineHeight,
    };
  });
  expect(root.fontSize).toBe("16px");
  expect(root.fontFamily).toContain("sans-serif");
  expect(root.fontFamily).not.toContain("Palatino");
  expect(root.lineHeight).toBe("24px");
});

test("prose spaces its children with its own margins; the first child carries none", async ({
  page,
}) => {
  await page.goto("/Bear-arithmetic");
  expect(await computed(page, ".prose > :first-child", "marginTop")).toBe("0px");
  // A paragraph that follows something stands 1.25em below it.
  const following = await page.evaluate(() => {
    const paragraph = [...document.querySelectorAll(".prose p")].find(
      (p) => p.previousElementSibling?.tagName === "P",
    );
    if (paragraph === undefined) {
      throw new Error("the page has no following paragraph");
    }
    return getComputedStyle(paragraph).marginTop;
  });
  expect(following).toBe("20px");
});

test("the heading baseline: a second-level heading is 1.5em at a 1.3333 line height", async ({
  page,
}) => {
  await page.goto("/Wikinder");
  expect(await computed(page, ".prose h2", "fontSize")).toBe("24px");
  const h2Height = parseFloat(await computed(page, ".prose h2", "lineHeight"));
  expect(near(h2Height, 32, 0.05)).toBe(true);
});

test("inline code is set in the monospace face, a step smaller, between backticks", async ({
  page,
}) => {
  await page.goto("/Next-prime-after-11-is-1111111111111111111");
  const selector = ".prose :not(pre) > code";
  expect(await computed(page, selector, "fontFamily")).toContain("ui-monospace");
  // The plugin sets code at 0.875em of the type around it:
  // the first code on this page stands in a table cell, at
  // the table's 14px, so its own size is 12.25px — the
  // ratio is the contract, not either number alone.
  const sizes = await page.evaluate((selectorText) => {
    const element = document.querySelector(selectorText);
    if (element === null || element.parentElement === null) {
      throw new Error(`no element matches ${selectorText}`);
    }
    return {
      code: parseFloat(getComputedStyle(element).fontSize),
      parent: parseFloat(getComputedStyle(element.parentElement).fontSize),
      tick: getComputedStyle(element, "::before").content,
    };
  }, selector);
  expect(near(sizes.code / sizes.parent, 0.875, 0.001)).toBe(true);
  expect(sizes.tick).toBe('"`"');
});

test("the page offers both colour schemes", async ({ page }) => {
  await page.goto("/Wikinder");
  const content = await page.evaluate(() =>
    document.querySelector('meta[name="color-scheme"]')?.getAttribute("content"),
  );
  expect(content).toBe("light dark");
});

test("the heading scale steps down: a third-level heading is 1.25em", async ({ page }) => {
  await page.goto("/Bear-arithmetic");
  expect(await computed(page, ".prose h3", "fontSize")).toBe("20px");
  const h3Height = parseFloat(await computed(page, ".prose h3", "lineHeight"));
  expect(near(h3Height, 32, 0.05)).toBe(true);
});

test("table cells are padded at the plugin's measure, and the rows are ruled", async ({ page }) => {
  await page.goto("/Bear-arithmetic");
  expect(await computed(page, ".prose table", "fontSize")).toBe("14px");
  // The plugin pads a cell at 0.5714286em (8px at the
  // table's 14px), and takes the padding off the outer
  // edges of the first and last columns — so the cell
  // measured for the inline padding is an inner one.
  const cell = ".prose td";
  const paddingTop = parseFloat(await computed(page, cell, "paddingTop"));
  const paddingLeft = parseFloat(
    await computed(page, ".prose tbody tr td:nth-child(2)", "paddingLeft"),
  );
  expect(near(paddingTop, 8, 0.01)).toBe(true);
  expect(near(paddingLeft, 8, 0.01)).toBe(true);
  expect(await computed(page, ".prose tbody tr", "borderBottomWidth")).toBe("1px");
  expect(await rgbOf(page, ".prose tbody tr", "borderBottomColor")).toBe("rgb(229, 231, 235)");
});

test("the date row is set a step smaller, in grey", async ({ page }) => {
  await page.goto("/Wikinder");
  const meta = "article header p";
  expect(await computed(page, meta, "fontSize")).toBe("14px");
  // Tailwind v4's gray-500, stated in oklch; in sRGB it
  // is #6a7282, not the v3 palette's #6b7280.
  expect(await rgbOf(page, meta, "color")).toBe("rgb(106, 114, 130)");
  // A modified date stands as its own time element, marked
  // as the modified one.
  const modified = await page.evaluate(() => {
    const element = document.querySelector("article header time[data-modified]");
    return element?.getAttribute("dateTime") ?? null;
  });
  expect(modified).not.toBeNull();
});

test("the frame's rows keep the gap the layout gives them", async ({ page }) => {
  await page.goto("/Wikinder");
  const gaps = await page.evaluate(() => {
    const root = document.body.querySelector(":scope > div.min-h-dvh");
    const header = document.querySelector("header");
    const footer = document.querySelector("footer");
    if (root === null || header === null || footer === null) {
      throw new Error("the page has no frame");
    }
    const [, row] = root.children;
    if (row === undefined) {
      throw new Error("the frame has no dock row");
    }
    return {
      above: row.getBoundingClientRect().top - header.getBoundingClientRect().bottom,
      below: footer.getBoundingClientRect().top - row.getBoundingClientRect().bottom,
    };
  });
  expect(near(gaps.above, 24, 1)).toBe(true);
  expect(near(gaps.below, 24, 1)).toBe(true);
});
