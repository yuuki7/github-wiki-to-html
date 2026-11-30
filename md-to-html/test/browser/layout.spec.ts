import { expect, test, type Page } from "@playwright/test";

// The stylesheet's contracts, in a real browser. page.css
// states the site's measures in its comments — the 66ch
// column, the half-measure sidebar, the breakpoint where
// the columns stack, the layers' order — and this file
// pins those statements to the rendered page, so a change
// to the stylesheet that breaks one fails here rather
// than reaching a reader. What is measured is computed
// style and geometry, never pixels in a screenshot: the
// numbers survive a different Palatino substitute, while
// a picture would not.

const near = (a: number, b: number, by = 2) => Math.abs(a - b) <= by;

// The width of `chs` characters in the type of the
// element matched by `selector`, measured on a probe
// stood inside it: a ch is the width of the type it is
// measured in, so every measure in this file is taken in
// the type it belongs to.
const measureCh = async (
  page: Page,
  selector: string,
  chs: number,
): Promise<number> =>
  page.evaluate(
    ({ selector, chs }) => {
      const host = document.querySelector(selector);
      if (host === null) throw new Error(`no element matches ${selector}`);
      const probe = document.createElement("div");
      probe.style.width = `${chs}ch`;
      probe.style.visibility = "hidden";
      host.appendChild(probe);
      const width = probe.getBoundingClientRect().width;
      probe.remove();
      return width;
    },
    { selector, chs },
  );

const computed = async (
  page: Page,
  selector: string,
  property: string,
): Promise<string> =>
  page.evaluate(
    ({ selector, property }) => {
      const element = document.querySelector(selector);
      if (element === null) throw new Error(`no element matches ${selector}`);
      return getComputedStyle(element)[property as never] as string;
    },
    { selector, property },
  );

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

test("the article's measure is 66ch, and the header, title block and footer share it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/Wikinder");
  const measure = await measureCh(page, ".article__main", 66);
  const boxes = await page.evaluate(() => {
    const read = (selector: string) => {
      const box = document
        .querySelector(selector)
        ?.getBoundingClientRect();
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
    return { rootX: root.x, rootW: root.width, mainX: main.x, mainW: main.width };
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

test("table of contents items step in by depth", async ({ page }) => {
  await page.goto("/Bear-arithmetic");
  expect(
    await computed(page, ".toc__item--depth-2", "marginLeft"),
  ).toBe("0px");
  expect(
    await computed(page, ".toc__item--depth-3", "marginLeft"),
  ).toBe("27px");
});

test("the home title keeps its corner clear for the launcher; an article's title does not", async ({
  page,
}) => {
  await page.goto("/");
  const homePadding = parseFloat(
    await computed(page, ".article__title", "paddingRight"),
  );
  expect(near(homePadding, 49.5, 0.6)).toBe(true);
  await page.goto("/Wikinder");
  expect(await computed(page, ".article__title", "paddingRight")).toBe("0px");
  // The article's launcher stands in its date row instead,
  // and the row keeps its dates clear of it.
  const metaPadding = parseFloat(
    await computed(page, ".article__meta", "paddingRight"),
  );
  expect(near(metaPadding, 49.5, 0.6)).toBe(true);
});

test("the language panel travels with its button as the page scrolls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 600 });
  await page.goto("/Wikinder");
  await page.locator(".language-menu__button").click();
  const panel = page.locator(".language-menu__panel");
  await panel.waitFor({ state: "visible" });
  const before = await page.evaluate(() => {
    const button = document
      .querySelector(".language-menu__button")
      ?.getBoundingClientRect();
    const panelBox = document
      .querySelector(".language-menu__panel")
      ?.getBoundingClientRect();
    if (button === undefined || panelBox === undefined) {
      throw new Error("the menu has no boxes");
    }
    return panelBox.y - button.y;
  });
  await page.evaluate(() => window.scrollTo(0, 400));
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => {
    const button = document
      .querySelector(".language-menu__button")
      ?.getBoundingClientRect();
    const panelBox = document
      .querySelector(".language-menu__panel")
      ?.getBoundingClientRect();
    if (button === undefined || panelBox === undefined) {
      throw new Error("the menu has no boxes");
    }
    return panelBox.y - button.y;
  });
  expect(near(after, before)).toBe(true);
  expect(
    await computed(page, ".language-menu__positioner", "zIndex"),
  ).toBe("60");
});

test("the drawer's panel is 85% of the screen and stands over the article", async ({
  page,
}) => {
  await page.setViewportSize({ width: 500, height: 800 });
  await page.goto("/Wikinder");
  await page.locator(".toc-toggle").click();
  const popup = page.locator(".sidebar-drawer__popup");
  await popup.waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  const box = await popup.boundingBox();
  if (box === null) throw new Error("the drawer panel has no box");
  expect(near(box.width, 425, 1)).toBe(true);
  const onTop = await page.evaluate(
    ({ x, y }) => {
      const hit = document.elementFromPoint(x, y);
      return hit?.closest(".sidebar-drawer__popup") !== null;
    },
    { x: box.x + box.width / 2, y: box.y + box.height / 2 },
  );
  expect(onTop).toBe(true);
  expect(
    await computed(page, ".sidebar-drawer__viewport", "zIndex"),
  ).toBe("40");
});

test("the floating window's frame is fixed, over the drawer's layer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto("/LilyPond-sheet-music");
  await page.click(".ai-launcher");
  await page
    .locator(".ai-assistant__window")
    .waitFor({ state: "visible" });
  expect(
    await computed(page, ".ai-assistant__window-frame", "position"),
  ).toBe("fixed");
  expect(await computed(page, ".ai-assistant__window-frame", "zIndex")).toBe(
    "50",
  );
});

test("the docked conversation stands at the screen's full height while the article scrolls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/LilyPond-sheet-music");
  await page.click(".ai-launcher");
  await page
    .locator(".ai-assistant__panel")
    .waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  const standing = await page.evaluate(async () => {
    window.scrollTo(0, 600);
    await new Promise((resolve) => setTimeout(resolve, 300));
    const sidebar = document.querySelector(".dock-ai .right-sidebar");
    if (sidebar === null) throw new Error("the dock has no sidebar");
    const box = sidebar.getBoundingClientRect();
    return { top: box.top, height: box.height };
  });
  expect(near(standing.top, 0, 1)).toBe(true);
  expect(near(standing.height, 900)).toBe(true);
});

test("the separator between the article and the panel is a slim strip with the resize cursor", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/Wikinder");
  await page.click(".ai-launcher");
  await page
    .locator(".ai-assistant__panel")
    .waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  const separator = await page.evaluate(() => {
    const element = document.querySelector(".dock-separator");
    if (element === null) throw new Error("the dock has no separator");
    return {
      width: element.getBoundingClientRect().width,
      cursor: getComputedStyle(element).cursor,
    };
  });
  expect(near(separator.width, 13.5, 1)).toBe(true);
  expect(separator.cursor).toBe("ew-resize");
});

test("the full screen's column is 66ch in the conversation's own type", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/Wikinder");
  await page.click(".ai-launcher");
  const panel = page.locator(".ai-assistant__panel");
  await panel.waitFor({ state: "visible" });
  await page.click('.ai-assistant__panel button[aria-label="Full screen"]');
  await page.waitForTimeout(500);
  const bodyClass = await page.evaluate(() => document.body.className);
  expect(bodyClass).toContain("ai-fullscreen");
  expect(await computed(page, ".header", "display")).toBe("none");
  const measure = await measureCh(page, ".ai-assistant__panel", 66);
  const logWidth = await page.evaluate(() => {
    const log = document.querySelector(".ai-assistant__log");
    if (log === null) throw new Error("the panel has no conversation");
    return log.getBoundingClientRect().width;
  });
  expect(near(logWidth, measure, 3)).toBe(true);
});

test("with reduced motion the window does not fade in; without it, it does", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto("/LilyPond-sheet-music");
  await page.click(".ai-launcher");
  await page
    .locator(".ai-assistant__window")
    .waitFor({ state: "visible" });
  expect(
    await computed(page, ".ai-assistant__window", "animationName"),
  ).toBe("none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/LilyPond-sheet-music");
  await page.click(".ai-launcher");
  await page
    .locator(".ai-assistant__window")
    .waitFor({ state: "visible" });
  expect(
    await computed(page, ".ai-assistant__window", "animationName"),
  ).toBe("ai-assistant-appear");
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
    return { dir: document.documentElement.dir, sidebarX: sidebar.x, mainX: main.x };
  });
  expect(layout.dir).toBe("rtl");
  expect(layout.sidebarX).toBeGreaterThan(layout.mainX);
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

test("the language button carries its arrow, and its panel is capped and scrolls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/Wikinder");
  const arrow = await page.evaluate(() => {
    const element = document.querySelector(".language-menu__button");
    if (element === null) throw new Error("the page has no language button");
    return getComputedStyle(element, "::after").content;
  });
  expect(arrow).toBe('"▾"');
  await page.locator(".language-menu__button").click();
  await page.locator(".language-menu__panel").waitFor({ state: "visible" });
  expect(await computed(page, ".language-menu__panel", "maxHeight")).toBe(
    "540px",
  );
  expect(await computed(page, ".language-menu__panel", "overflowY")).toBe(
    "auto",
  );
});

test("the drawer's title is for readers who do not see it: present, and hidden", async ({
  page,
}) => {
  await page.setViewportSize({ width: 500, height: 800 });
  await page.goto("/Wikinder");
  await page.locator(".toc-toggle").click();
  await page
    .locator(".sidebar-drawer__popup")
    .waitFor({ state: "visible" });
  expect(await computed(page, ".sidebar-drawer__title", "width")).toBe("1px");
  expect(await computed(page, ".sidebar-drawer__title", "height")).toBe("1px");
  expect(await computed(page, ".sidebar-drawer__title", "clipPath")).toBe(
    "inset(50%)",
  );
});

test("on a wide screen with the panel standing, the drawer takes the sidebar's own measure", async ({
  page,
}) => {
  await page.setViewportSize({ width: 2000, height: 1000 });
  await page.goto("/Wikinder");
  await page.click(".ai-launcher");
  await page
    .locator(".ai-assistant__panel")
    .waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  await page.locator(".toc-toggle").click();
  const popup = page.locator(".sidebar-drawer__popup");
  await popup.waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  const box = await popup.boundingBox();
  if (box === null) throw new Error("the drawer panel has no box");
  const measure = await measureCh(page, "body", 33);
  expect(near(box.width, measure + 36, 3)).toBe(true);
});

test("the floating window is a rounded card with a hairline edge and a shadow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto("/LilyPond-sheet-music");
  await page.click(".ai-launcher");
  await page
    .locator(".ai-assistant__window")
    .waitFor({ state: "visible" });
  expect(await computed(page, ".ai-assistant__window", "borderRadius")).toBe(
    "18px",
  );
  expect(await computed(page, ".ai-assistant__window", "borderTopWidth")).toBe(
    "1px",
  );
  expect(await computed(page, ".ai-assistant__window", "boxShadow")).not.toBe(
    "none",
  );
});

test("the docked panel is ruled off from the article at its start edge", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/Wikinder");
  await page.click(".ai-launcher");
  await page
    .locator(".ai-assistant__panel")
    .waitFor({ state: "visible" });
  expect(
    await computed(page, ".dock-ai .ai-assistant__panel", "borderLeftWidth"),
  ).toBe("1px");
  expect(
    await computed(page, ".dock-ai .ai-assistant__panel", "borderLeftColor"),
  ).toBe("rgb(208, 215, 222)");
});

test("in the full screen the heading keeps the page's serif while the conversation is sans", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/Wikinder");
  await page.click(".ai-launcher");
  await page
    .locator(".ai-assistant__panel")
    .waitFor({ state: "visible" });
  await page.click('.ai-assistant__panel button[aria-label="Full screen"]');
  await page.waitForTimeout(500);
  expect(
    await computed(page, ".ai-assistant__panel", "fontFamily"),
  ).toBe("sans-serif");
  expect(
    await computed(page, ".ai-assistant__title", "fontFamily"),
  ).toContain("Palatino");
});

// A conversation restored from the session's stored
// history: the bubbles' colours, sides and breathing are
// the stylesheet's, and they are pinned here because no
// engine is needed to render them — the history is seeded
// before the page loads, in the shape the client itself
// stores.
const seedHistory = async (page: Page) => {
  await page.addInitScript(() => {
    const messages = [
      { id: "1", role: "user", parts: [{ type: "text", text: "one" }] },
      { id: "2", role: "user", parts: [{ type: "text", text: "two" }] },
      { id: "3", role: "assistant", parts: [{ type: "text", text: "three" }] },
      { id: "4", role: "user", parts: [{ type: "text", text: "four" }] },
    ];
    sessionStorage.setItem("ai-assistant-history", JSON.stringify(messages));
  });
};

test("the conversation's bubbles stand on their sides, in their colours, breathing by speaker", async ({
  page,
}) => {
  await seedHistory(page);
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto("/Wikinder");
  await page.click(".ai-launcher");
  const bubbles = page.locator(".ai-assistant__message");
  await bubbles.first().waitFor({ state: "visible" });
  expect(await bubbles.count()).toBe(4);
  const read = async (index: number, property: string) =>
    bubbles.nth(index).evaluate(
      (element, property) =>
        (getComputedStyle(element) as unknown as Record<string, string>)[
          property
        ],
      property,
    );
  expect(await read(0, "backgroundColor")).toBe("rgb(30, 156, 241)");
  expect(await read(0, "color")).toBe("rgb(255, 255, 255)");
  // Chromium computes the flex ends to their logical
  // names: flex-end is "flow-end", flex-start "flow-start".
  expect(await read(0, "alignSelf")).toBe("flow-end");
  expect(await read(0, "borderRadius")).toBe("25.2px");
  // A run on one side stays close; a change of speaker
  // breathes.
  expect(await read(1, "marginTop")).toBe("5.4px");
  expect(await read(2, "backgroundColor")).toBe("rgb(242, 242, 242)");
  expect(await read(2, "color")).toBe("rgb(0, 0, 0)");
  expect(await read(2, "alignSelf")).toBe("flow-start");
  expect(await read(2, "marginTop")).toBe("18px");
  expect(await read(3, "marginTop")).toBe("18px");
  expect(await computed(page, ".ai-assistant__log", "fontFamily")).toBe(
    "sans-serif",
  );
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

test("the send button is a disc: faint and idle while the field is empty, dark once there is something to send", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto("/Wikinder");
  await page.click(".ai-launcher");
  await page
    .locator(".ai-assistant__window")
    .waitFor({ state: "visible" });
  const send = page.locator(".ai-assistant__send");
  await expect(send).toBeDisabled();
  expect(await computed(page, ".ai-assistant__send", "backgroundColor")).toBe(
    "rgb(246, 248, 250)",
  );
  expect(await computed(page, ".ai-assistant__send", "borderRadius")).toBe(
    "50%",
  );
  const box = await send.boundingBox();
  if (box === null) throw new Error("the send button has no box");
  expect(near(box.width, 36, 1)).toBe(true);
  expect(near(box.height, 36, 1)).toBe(true);
  await page.locator(".ai-assistant__input").fill("hello");
  await expect(send).toBeEnabled();
  expect(await computed(page, ".ai-assistant__send", "backgroundColor")).toBe(
    "rgba(0, 0, 0, 0.85)",
  );
});
