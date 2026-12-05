import { expect, test } from "@playwright/test";
import { computed, measureCh, near } from "./layout-helpers";

test("table of contents items step in by depth", async ({ page }) => {
  await page.goto("/Bear-arithmetic");
  expect(await computed(page, ".toc__item--depth-2", "marginLeft")).toBe("0px");
  expect(await computed(page, ".toc__item--depth-3", "marginLeft")).toBe(
    "27px",
  );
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
  expect(await computed(page, ".language-menu__positioner", "zIndex")).toBe(
    "60",
  );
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
  expect(await computed(page, ".sidebar-drawer__viewport", "zIndex")).toBe(
    "40",
  );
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
  await page.locator(".sidebar-drawer__popup").waitFor({ state: "visible" });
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
  await page.locator(".ai-assistant__panel").waitFor({ state: "visible" });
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
