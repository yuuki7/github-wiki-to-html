import { expect, test } from "@playwright/test";
import { computed, measureCh, near } from "./layout-helpers";

test("the article's measure is 66ch, and the header, title block and footer share it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/Wikinder");
  const measure = await measureCh(page, ".article__main", 66);
  const boxes = await page.evaluate(() => {
    const read = (selector: string) => {
      const box = document.querySelector(selector)?.getBoundingClientRect();
      if (box === undefined) throw new Error(`no box for ${selector}`);
      return { x: box.x, width: box.width };
    };
    return {
      header: read(".header"),
      articleHeader: read(".article__header"),
      main: read(".article__main"),
      footer: read(".footer"),
    };
  });
  for (const box of Object.values(boxes)) {
    expect(near(box.width, measure, 1)).toBe(true);
    expect(near(box.x, boxes.main.x, 1)).toBe(true);
  }
});

test("no page scrolls sideways, at a wide, a medium or a narrow width", async ({
  page,
}) => {
  const paths = [
    "/",
    "/Wikinder",
    "/ja",
    "/ar",
    "/Bear-arithmetic",
    "/LilyPond-sheet-music",
  ];
  for (const width of [1600, 800, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of paths) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});

test("a table wider than the column scrolls inside its wrapper, not the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/Bear-arithmetic");
  const result = await page.evaluate(() => {
    const wrapper = document.querySelector(".table-scroll");
    const table = wrapper?.querySelector("table");
    if (wrapper === null || table === undefined || table === null) {
      throw new Error("the page has no wrapped table");
    }
    // No table in the corpus is wider than the narrow
    // column, so the width is forced: the contract under
    // test is the wrapper's, not the corpus's.
    (table as HTMLElement).style.width = "200%";
    return {
      overflowX: getComputedStyle(wrapper).overflowX,
      scrolls: wrapper.scrollWidth > wrapper.clientWidth,
      pageOverflow:
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    };
  });
  expect(result.overflowX).toBe("auto");
  expect(result.scrolls).toBe(true);
  expect(result.pageOverflow).toBeLessThanOrEqual(0);
});

test("the breakpoint: at 960px the sidebar folds away, at 961px it stands", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 900 });
  await page.goto("/Wikinder");
  expect(await computed(page, ".left-sidebar", "display")).toBe("none");
  expect(await computed(page, ".toc-toggle", "display")).toBe("inline-flex");
  await page.setViewportSize({ width: 961, height: 900 });
  await page.goto("/Wikinder");
  expect(await computed(page, ".left-sidebar", "display")).toBe("block");
  expect(await computed(page, ".toc-toggle", "display")).toBe("none");
});

test("below the breakpoint the article keeps its measure, centred in the single column", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto("/Wikinder");
  const measure = await measureCh(page, ".article__main", 66);
  const boxes = await page.evaluate(() => {
    const root = document.querySelector(".page-root")?.getBoundingClientRect();
    const main = document
      .querySelector(".article__main")
      ?.getBoundingClientRect();
    if (root === undefined || main === undefined) {
      throw new Error("the page has no boxes");
    }
    return {
      rootX: root.x,
      rootW: root.width,
      mainX: main.x,
      mainW: main.width,
    };
  });
  expect(near(boxes.mainW, measure, 1)).toBe(true);
  const leftGap = boxes.mainX - boxes.rootX;
  const rightGap = boxes.rootX + boxes.rootW - (boxes.mainX + boxes.mainW);
  expect(near(leftGap, rightGap, 1)).toBe(true);
});

test("the sidebar's measure is half the article's, its list unmarked and its rows spaced", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/Wikinder");
  const half = await measureCh(page, ".left-sidebar", 33);
  const sidebar = await page.evaluate(() => {
    const box = document
      .querySelector(".left-sidebar")
      ?.getBoundingClientRect();
    if (box === undefined) throw new Error("the sidebar has no box");
    return box.width;
  });
  expect(sidebar).toBeLessThanOrEqual(half + 1);
  expect(await computed(page, ".left-sidebar ul", "listStyleType")).toBe(
    "none",
  );
  const padding = parseFloat(
    await computed(page, ".left-sidebar li", "paddingTop"),
  );
  expect(near(padding, 6.3, 0.4)).toBe(true);
});

test("the sidebar sticks at the page's row gap as the article scrolls past", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 700 });
  await page.goto("/LilyPond-sheet-music");
  const stuck = await page.evaluate(async () => {
    window.scrollTo(0, 1200);
    await new Promise((resolve) => setTimeout(resolve, 300));
    const sidebar = document.querySelector(".left-sidebar");
    if (sidebar === null) throw new Error("the page has no sidebar");
    return {
      top: sidebar.getBoundingClientRect().top,
      lineHeight: parseFloat(
        getComputedStyle(document.documentElement).lineHeight,
      ),
    };
  });
  expect(near(stuck.top, stuck.lineHeight, 3)).toBe(true);
});

test("in a right-to-left language the sidebar stands at the right", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/ar/Wikinder");
  const layout = await page.evaluate(() => {
    const sidebar = document
      .querySelector(".left-sidebar")
      ?.getBoundingClientRect();
    const main = document
      .querySelector(".article__main")
      ?.getBoundingClientRect();
    if (sidebar === undefined || main === undefined) {
      throw new Error("the page has no boxes");
    }
    return {
      dir: document.documentElement.dir,
      sidebarX: sidebar.x,
      mainX: main.x,
    };
  });
  expect(layout.dir).toBe("rtl");
  expect(layout.sidebarX).toBeGreaterThan(layout.mainX);
});

test("on a narrow screen the header fits its column, and the launcher stands where a thumb can reach it", async ({
  page,
}) => {
  // LilyPond's article would prefer to be wider than a
  // phone; its header must not follow it out of the screen.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/LilyPond-sheet-music");
  const boxes = await page.evaluate(() => {
    const read = (selector: string) => {
      const element = document.querySelector(selector);
      if (element === null) throw new Error(`no element matches ${selector}`);
      const box = element.getBoundingClientRect();
      return { left: box.left, right: box.right, width: box.width };
    };
    return {
      header: read(".article__header"),
      meta: read(".article__meta"),
      launcher: read(".article__meta .ai-launcher"),
      innerWidth: window.innerWidth,
    };
  });
  expect(boxes.header.width).toBeLessThanOrEqual(boxes.innerWidth);
  expect(boxes.meta.right).toBeLessThanOrEqual(boxes.innerWidth);
  expect(boxes.launcher.left).toBeGreaterThanOrEqual(0);
  expect(boxes.launcher.right).toBeLessThanOrEqual(boxes.innerWidth);
});
