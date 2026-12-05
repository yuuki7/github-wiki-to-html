import { expect, test, type Page } from "@playwright/test";
import { computed, measureCh, near } from "./layout-helpers";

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

test("the floating window's frame is fixed, over the drawer's layer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto("/LilyPond-sheet-music");
  await page.click(".ai-launcher");
  await page.locator(".ai-assistant__window").waitFor({ state: "visible" });
  expect(await computed(page, ".ai-assistant__window-frame", "position")).toBe(
    "fixed",
  );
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
  await page.locator(".ai-assistant__panel").waitFor({ state: "visible" });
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
  await page.locator(".ai-assistant__panel").waitFor({ state: "visible" });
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
  await page.locator(".ai-assistant__window").waitFor({ state: "visible" });
  expect(await computed(page, ".ai-assistant__window", "animationName")).toBe(
    "none",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/LilyPond-sheet-music");
  await page.click(".ai-launcher");
  await page.locator(".ai-assistant__window").waitFor({ state: "visible" });
  expect(await computed(page, ".ai-assistant__window", "animationName")).toBe(
    "ai-assistant-appear",
  );
});

test("the floating window is a rounded card with a hairline edge and a shadow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto("/LilyPond-sheet-music");
  await page.click(".ai-launcher");
  await page.locator(".ai-assistant__window").waitFor({ state: "visible" });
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
  await page.locator(".ai-assistant__panel").waitFor({ state: "visible" });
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
  await page.locator(".ai-assistant__panel").waitFor({ state: "visible" });
  await page.click('.ai-assistant__panel button[aria-label="Full screen"]');
  await page.waitForTimeout(500);
  expect(await computed(page, ".ai-assistant__panel", "fontFamily")).toBe(
    "sans-serif",
  );
  expect(await computed(page, ".ai-assistant__title", "fontFamily")).toContain(
    "Palatino",
  );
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
    bubbles
      .nth(index)
      .evaluate(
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

test("the send button is a disc: faint and idle while the field is empty, dark once there is something to send", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto("/Wikinder");
  await page.click(".ai-launcher");
  await page.locator(".ai-assistant__window").waitFor({ state: "visible" });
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
