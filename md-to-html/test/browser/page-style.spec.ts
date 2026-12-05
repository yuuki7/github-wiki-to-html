import { expect, test } from "@playwright/test";
import { computed, measureCh, near } from "./layout-helpers";

test("the root type is 112.5% Palatino, at the stylesheet's own line height", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/Wikinder");
  const root = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    const probe = document.createElement("div");
    probe.style.visibility = "hidden";
    document.body.appendChild(probe);
    probe.style.height = "1ex";
    const ex = probe.getBoundingClientRect().height;
    probe.style.width = "66ch";
    const ch66 = probe.getBoundingClientRect().width;
    probe.remove();
    return {
      fontSize: style.fontSize,
      fontFamily: style.fontFamily,
      lineHeight: parseFloat(style.lineHeight),
      ex,
      ch66,
    };
  });
  expect(root.fontSize).toBe("18px");
  expect(root.fontFamily).toContain("Palatino");
  // Bringhurst's equation, as the stylesheet states it:
  // 1em + 1ex + the measure / 250.
  expect(near(root.lineHeight, 18 + root.ex + root.ch66 / 250, 0.75)).toBe(
    true,
  );
});

test("article children carry no margins; the column's own gap spaces them", async ({
  page,
}) => {
  await page.goto("/Wikinder");
  expect(await computed(page, ".article__main > *", "marginTop")).toBe("0px");
  expect(await computed(page, ".article__main", "rowGap")).toBe("18px");
});

test("the heading baseline: a second-level heading is 1.5em at a 1.25 line height", async ({
  page,
}) => {
  await page.goto("/Wikinder");
  expect(await computed(page, ".article__main h2", "fontSize")).toBe("27px");
  expect(await computed(page, ".article__main h2", "lineHeight")).toBe(
    "33.75px",
  );
});

test("inline code is set in the monospace face on the muted ground", async ({
  page,
}) => {
  await page.goto("/Next-prime-after-11-is-1111111111111111111");
  const selector = ".article__main :not(pre) > code";
  expect(await computed(page, selector, "fontFamily")).toContain("monospace");
  expect(await computed(page, selector, "backgroundColor")).toBe(
    "rgb(246, 248, 250)",
  );
  expect(await computed(page, selector, "fontSize")).toBe("15.3px");
});

test("the page offers both colour schemes", async ({ page }) => {
  await page.goto("/Wikinder");
  const content = await page.evaluate(() =>
    document
      .querySelector('meta[name="color-scheme"]')
      ?.getAttribute("content"),
  );
  expect(content).toBe("light dark");
});

test("the heading scale steps down: a third-level heading is 1.25em", async ({
  page,
}) => {
  await page.goto("/Bear-arithmetic");
  expect(await computed(page, ".article__main h3", "fontSize")).toBe("22.5px");
  expect(await computed(page, ".article__main h3", "lineHeight")).toBe(
    "28.125px",
  );
});

test("table cells are ruled with the border colour, at the stylesheet's padding", async ({
  page,
}) => {
  await page.goto("/Bear-arithmetic");
  expect(await computed(page, ".article__main table", "borderCollapse")).toBe(
    "collapse",
  );
  const cell = ".article__main td";
  expect(await computed(page, cell, "borderTopWidth")).toBe("1px");
  expect(await computed(page, cell, "borderTopColor")).toBe(
    "rgb(208, 215, 222)",
  );
  expect(await computed(page, cell, "paddingTop")).toBe("6.75px");
  expect(await computed(page, cell, "paddingLeft")).toBe("13.5px");
});

test("the date row is set a step smaller, and a modified date carries its pencil", async ({
  page,
}) => {
  await page.goto("/Wikinder");
  expect(await computed(page, ".article__meta", "fontSize")).toBe("17.1px");
  const pencil = await page.evaluate(() => {
    const element = document.querySelector(".article__date--modified");
    if (element === null) throw new Error("the page has no modified date");
    return getComputedStyle(element, "::before").content;
  });
  expect(pencil).toBe('"✏️"');
});

test("the header and footer keep their distance in line heights", async ({
  page,
}) => {
  await page.goto("/Wikinder");
  const margins = await page.evaluate(() => {
    const lineHeight = parseFloat(
      getComputedStyle(document.documentElement).lineHeight,
    );
    const read = (selector: string, property: string) => {
      const element = document.querySelector(selector);
      if (element === null) throw new Error(`no element matches ${selector}`);
      return parseFloat(getComputedStyle(element).getPropertyValue(property));
    };
    return {
      lineHeight,
      headerTop: read(".header > :first-child", "margin-top"),
      footerTop: read(".footer > :first-child", "margin-top"),
      footerBottom: read(".footer > :last-child", "margin-bottom"),
    };
  });
  expect(near(margins.headerTop, margins.lineHeight / 2, 0.6)).toBe(true);
  expect(near(margins.footerTop, margins.lineHeight, 0.6)).toBe(true);
  expect(near(margins.footerBottom, margins.lineHeight / 2, 0.6)).toBe(true);
});
