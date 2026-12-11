import { expect, test } from "@playwright/test";
import { computed, near } from "./layout-helpers";

const languageButton = "header >> nth=0 >> button";
const languagePanel = "[data-language-panel]";
const drawerPopup = "[data-drawer-popup]";
const tocToggle = 'article header h1 button[aria-label="Contents"]';

test("table of contents items step in by depth", async ({ page }) => {
  await page.goto("/Bear-arithmetic");
  expect(await computed(page, 'aside li[data-depth="2"]', "marginLeft")).toBe("0px");
  expect(await computed(page, 'aside li[data-depth="3"]', "marginLeft")).toBe("24px");
});

test("the language panel travels with its button as the page scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 600 });
  await page.goto("/Wikinder");
  await page.locator(languageButton).click();
  const panel = page.locator(languagePanel);
  await panel.waitFor({ state: "visible" });
  const offset = () =>
    page.evaluate(() => {
      const button = document.querySelector("header button")?.getBoundingClientRect();
      const panelBox = document.querySelector("[data-language-panel]")?.getBoundingClientRect();
      if (button === undefined || panelBox === undefined) {
        throw new Error("the menu has no boxes");
      }
      return panelBox.y - button.y;
    });
  const before = await offset();
  await page.evaluate(() => window.scrollTo(0, 400));
  await page.waitForTimeout(300);
  const after = await offset();
  expect(near(after, before)).toBe(true);
  const zIndex = await page.evaluate(() => {
    const panelElement = document.querySelector("[data-language-panel]");
    const positioner = panelElement?.parentElement;
    if (positioner === undefined || positioner === null) {
      throw new Error("the panel has no positioner");
    }
    return getComputedStyle(positioner).zIndex;
  });
  expect(zIndex).toBe("60");
});

test("the drawer's panel is a fixed measure of the screen and stands over the article", async ({
  page,
}) => {
  await page.setViewportSize({ width: 500, height: 800 });
  await page.goto("/Wikinder");
  await page.locator(tocToggle).click();
  const popup = page.locator(drawerPopup);
  await popup.waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  const box = await popup.boundingBox();
  if (box === null) {
    throw new Error("the drawer panel has no box");
  }
  // Drawer is 85vw capped at max-w-80 (320px); at 500px the cap stands,
  // since 85vw would be 425px.
  expect(near(box.width, 320, 1)).toBe(true);
  const onTop = await page.evaluate(
    ({ x, y }) => {
      const hit = document.elementFromPoint(x, y);
      return hit?.closest("[data-drawer-popup]") !== null;
    },
    { x: box.x + box.width / 2, y: box.y + box.height / 2 },
  );
  expect(onTop).toBe(true);
  const zIndex = await page.evaluate(() => {
    const popupElement = document.querySelector("[data-drawer-popup]");
    const viewport = popupElement?.parentElement;
    if (viewport === undefined || viewport === null) {
      throw new Error("the drawer has no viewport");
    }
    return getComputedStyle(viewport).zIndex;
  });
  expect(zIndex).toBe("40");
});

test("the language button carries its arrow, and its panel is capped and scrolls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/Wikinder");
  const arrow = await page.evaluate(() => {
    const element = document.querySelector("header button");
    if (element === null) {
      throw new Error("the page has no language button");
    }
    return element.querySelector("svg") !== null;
  });
  expect(arrow).toBe(true);
  await page.locator(languageButton).click();
  await page.locator(languagePanel).waitFor({ state: "visible" });
  expect(await computed(page, languagePanel, "maxHeight")).toBe("540px");
  expect(await computed(page, languagePanel, "overflowY")).toBe("auto");
});

test("the drawer's title is for readers who do not see it: present, and hidden", async ({
  page,
}) => {
  await page.setViewportSize({ width: 500, height: 800 });
  await page.goto("/Wikinder");
  await page.locator(tocToggle).click();
  await page.locator(drawerPopup).waitFor({ state: "visible" });
  expect(await computed(page, "[data-drawer-popup] h2", "width")).toBe("1px");
  expect(await computed(page, "[data-drawer-popup] h2", "height")).toBe("1px");
  expect(await computed(page, "[data-drawer-popup] h2", "clipPath")).toBe("inset(50%)");
});

test("on a wide screen with the panel standing, the drawer keeps its own measure", async ({
  page,
}) => {
  await page.setViewportSize({ width: 2000, height: 1000 });
  await page.goto("/Wikinder");
  await page.click('button[aria-label="AI"]');
  await page.locator("[data-ai-panel]").waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  await page.locator(tocToggle).click();
  const popup = page.locator(drawerPopup);
  await popup.waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  const box = await popup.boundingBox();
  if (box === null) {
    throw new Error("the drawer panel has no box");
  }
  expect(near(box.width, 320, 1)).toBe(true);
});
