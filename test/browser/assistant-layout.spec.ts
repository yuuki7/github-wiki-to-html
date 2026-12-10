import { type Page, expect, test } from "@playwright/test";
import { computed, measureCh, near, rgbOf } from "./layout-helpers";

const launcher = 'button[aria-label="AI"]';
const panel = "[data-ai-panel]";
const aiWindowSelector = "[data-ai-frame] > div";

test("the home title keeps its corner clear for the launcher; an article's title does not", async ({
  page,
}) => {
  await page.goto("/");
  const homePadding = parseFloat(await computed(page, "article header h1", "paddingRight"));
  expect(near(homePadding, 44, 0.6)).toBe(true);
  await page.goto("/Wikinder");
  expect(await computed(page, "article header h1", "paddingRight")).toBe("0px");
  // The article's launcher stands in its date row instead,
  // and the row keeps its dates clear of it.
  const metaPadding = parseFloat(await computed(page, "article header p", "paddingRight"));
  expect(near(metaPadding, 44, 0.6)).toBe(true);
});

test("the floating window's frame is fixed, over the drawer's layer", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto("/LilyPond-sheet-music");
  await page.click(launcher);
  await page.locator(aiWindowSelector).waitFor({ state: "visible" });
  expect(await computed(page, "[data-ai-frame]", "position")).toBe("fixed");
  expect(await computed(page, "[data-ai-frame]", "zIndex")).toBe("50");
});

test("the docked conversation stands at the screen's full height while the article scrolls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/LilyPond-sheet-music");
  await page.click(launcher);
  await page.locator(panel).waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  const standing = await page.evaluate(async () => {
    window.scrollTo(0, 600);
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
    const [, sidebar] = document.querySelectorAll("aside");
    if (sidebar === undefined) {
      throw new Error("the dock has no sidebar");
    }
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
  await page.click(launcher);
  await page.locator(panel).waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  const separator = await page.evaluate(() => {
    const element = document.querySelector("[data-separator]");
    if (element === null) {
      throw new Error("the dock has no separator");
    }
    return {
      width: element.getBoundingClientRect().width,
      cursor: getComputedStyle(element).cursor,
    };
  });
  expect(near(separator.width, 12, 1)).toBe(true);
  expect(separator.cursor).toBe("ew-resize");
});

test("the full screen takes the whole viewport, and the page's regions go", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/Wikinder");
  await page.click(launcher);
  await page.locator(panel).waitFor({ state: "visible" });
  await page.click('[data-ai-panel] button[aria-label="Full screen"]');
  await page.waitForTimeout(500);
  await expect(page.locator("header").first()).toBeHidden();
  await expect(page.locator("main")).toBeHidden();
  await expect(page.locator("footer")).toBeHidden();
  const box = await page.locator(panel).boundingBox();
  if (box === null) {
    throw new Error("the panel has no box");
  }
  expect(near(box.x, 0, 1)).toBe(true);
  expect(near(box.y, 0, 1)).toBe(true);
  expect(near(box.width, 1200, 1)).toBe(true);
  expect(near(box.height, 900, 1)).toBe(true);
  // The conversation stands in a column of the prose
  // measure, centred in the screen.
  const measure = await measureCh(page, panel, 65);
  const logWidth = await page.evaluate(() => {
    const log = document.querySelector("[data-ai-log]");
    if (log === null) {
      throw new Error("the panel has no conversation");
    }
    return log.getBoundingClientRect().width;
  });
  expect(near(logWidth, measure, 3)).toBe(true);
});

test("with reduced motion the window does not fade in; without it, it does", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto("/LilyPond-sheet-music");
  await page.click(launcher);
  await page.locator(aiWindowSelector).waitFor({ state: "visible" });
  expect(await computed(page, aiWindowSelector, "animationName")).toBe("none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/LilyPond-sheet-music");
  await page.click(launcher);
  await page.locator(aiWindowSelector).waitFor({ state: "visible" });
  expect(await computed(page, aiWindowSelector, "animationName")).toBe("appear");
});

test("the floating window is a rounded card with a hairline edge and a shadow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto("/LilyPond-sheet-music");
  await page.click(launcher);
  await page.locator(aiWindowSelector).waitFor({ state: "visible" });
  expect(await computed(page, aiWindowSelector, "borderRadius")).toBe("16px");
  expect(await computed(page, aiWindowSelector, "borderTopWidth")).toBe("1px");
  expect(await computed(page, aiWindowSelector, "boxShadow")).not.toBe("none");
});

test("the docked panel is ruled off from the article at its start edge", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/Wikinder");
  await page.click(launcher);
  await page.locator(panel).waitFor({ state: "visible" });
  expect(await computed(page, panel, "borderLeftWidth")).toBe("1px");
  expect(await rgbOf(page, panel, "borderLeftColor")).toBe("rgb(229, 231, 235)");
});

// A conversation restored from the session's stored
// history: the bubbles' colours, sides and breathing are
// the design's, and they are pinned here because no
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
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto("/Wikinder");
  await page.click(launcher);
  const bubbles = page.locator("[data-role]");
  await bubbles.first().waitFor({ state: "visible" });
  expect(await bubbles.count()).toBe(4);
  const read = (index: number, property: string) =>
    bubbles
      .nth(index)
      .evaluate(
        (element, propertyName) =>
          (getComputedStyle(element) as unknown as Record<string, string>)[propertyName],
        property,
      );
  const colour = (index: number, property: "backgroundColor" | "color") =>
    bubbles.nth(index).evaluate((element, propertyName) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 1;
      const context = canvas.getContext("2d");
      if (context === null) {
        throw new Error("no 2d context");
      }
      context.fillStyle = getComputedStyle(element)[propertyName];
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
      return `rgb(${r!}, ${g!}, ${b!})`;
    }, property);
  // Tailwind v4 states sky-500 in oklch; in sRGB it is
  // #00a6f4, not the v3 palette's #0ea5e9.
  expect(await colour(0, "backgroundColor")).toBe("rgb(0, 166, 244)");
  expect(await colour(0, "color")).toBe("rgb(255, 255, 255)");
  // Chromium computes the flex ends to their logical
  // names: self-end is "flow-end", self-start "flow-start".
  expect(await read(0, "alignSelf")).toBe("flow-end");
  expect(await read(0, "borderRadius")).toBe("24px");
  // A run on one side stays close; a change of speaker
  // breathes.
  expect(await read(1, "marginTop")).toBe("4px");
  expect(await colour(2, "backgroundColor")).toBe("rgb(243, 244, 246)");
  expect(await colour(2, "color")).toBe("rgb(0, 0, 0)");
  expect(await read(2, "alignSelf")).toBe("flow-start");
  expect(await read(2, "marginTop")).toBe("16px");
  expect(await read(3, "marginTop")).toBe("16px");
  expect(await computed(page, "[data-ai-log]", "fontFamily")).toContain("sans-serif");
});

test("the send button is a disc: faint and idle while the field is empty, dark once there is something to send", async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto("/Wikinder");
  await page.click(launcher);
  await page.locator(aiWindowSelector).waitFor({ state: "visible" });
  const send = page.locator('form button[type="submit"]');
  await expect(send).toBeDisabled();
  expect(await rgbOf(page, 'form button[type="submit"]', "backgroundColor")).toBe(
    "rgb(243, 244, 246)",
  );
  // A fully rounded disc: Tailwind's rounded-full computes
  // to an enormous radius, so the contract is that the
  // radius reaches at least half the disc.
  const radius = parseFloat(await computed(page, 'form button[type="submit"]', "borderRadius"));
  expect(radius).toBeGreaterThanOrEqual(16);
  const box = await send.boundingBox();
  if (box === null) {
    throw new Error("the send button has no box");
  }
  expect(near(box.width, 32, 1)).toBe(true);
  expect(near(box.height, 32, 1)).toBe(true);
  await page.locator("textarea").fill("hello");
  await expect(send).toBeEnabled();
  expect(await rgbOf(page, 'form button[type="submit"]', "backgroundColor")).toBe(
    "rgba(0, 0, 0, 0.85)",
  );
});

test("each bubble names its speaker for readers who do not see its colour", async ({ page }) => {
  await seedHistory(page);
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto("/Wikinder");
  await page.click(launcher);
  const bubbles = page.locator("[data-role]");
  await bubbles.first().waitFor({ state: "visible" });
  // The history seeds two user messages, one assistant message, then a user one.
  await expect(bubbles.nth(0)).toContainText("You:");
  await expect(bubbles.nth(2)).toContainText("Assistant:");
  await expect(bubbles.nth(3)).toContainText("You:");
});
