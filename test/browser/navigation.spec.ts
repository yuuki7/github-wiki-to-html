import { type Page, expect, test } from "@playwright/test";

// Navigation in the built site: the frame (header, sidebars, root layout) is
// the reader's place, and moving replaces only the article. A mark left on the
// window must survive every move, across languages too.

const markWindow = async (page: Page) => {
  await page.evaluate(() => {
    (window as unknown as { frameMark?: string }).frameMark = "kept";
  });
};

const windowMark = (page: Page) =>
  page.evaluate(() => (window as unknown as { frameMark?: string }).frameMark);

test("moving between articles in one language keeps the frame", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/Wikinder.html");
  await markWindow(page);

  // An article page's own links are the reader's path to
  // the next article: the first internal one in the body.
  const links = page.locator("main a[href^='/']");
  const count = await links.count();
  let moved = false;
  for (let i = 0; i < count; i++) {
    const href = await links.nth(i).getAttribute("href");
    if (href && href !== "/Wikinder" && !href.includes("#")) {
      await links.nth(i).click();
      await page.waitForURL(`**${href}`);
      moved = true;
      break;
    }
  }
  expect(moved).toBe(true);
  expect(await windowMark(page)).toBe("kept");
});

test("moving across languages keeps the frame and changes the language", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/ja");
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await markWindow(page);

  await page.locator("header >> nth=0 >> button").click();
  await page.locator("[data-language-panel] a[href='/de']").click();
  await page.waitForURL("**/de");
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  // The panel belongs to the frame, which survives the move: the
  // choice must close it, or it would stand open over the new page.
  await expect(page.locator("[data-language-panel]")).toHaveCount(0);
  expect(await windowMark(page)).toBe("kept");
});

test("moving to a root-level original keeps the frame and its language", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/");
  await markWindow(page);

  // Anemone is a Chinese original served at the root. The home list links its
  // English version; the Chinese entry is the original. The document's
  // language follows the page, not the path's shape.
  await page.locator("aside a[href='/en/Anemone']").click();
  await page.waitForURL("**/en/Anemone");
  await page.locator("header >> nth=0 >> button").click();
  await page.locator("[data-language-panel] a[href='/Anemone']").click();
  await page.waitForURL("**/Anemone");
  await expect(page.locator("html")).toHaveAttribute("lang", "zh");
  expect(await windowMark(page)).toBe("kept");
});

test("the language menu offers the page's other languages, not its own", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/Wikinder.html");
  await page.locator("header >> nth=0 >> button").click();

  const panel = page.locator("[data-language-panel]");
  const hrefs = await panel
    .locator("a")
    .evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute("href")));
  expect(hrefs.sort()).toEqual([
    "/ar/Wikinder",
    "/de/Wikinder",
    "/ja/Wikinder",
    "/zh-hant/Wikinder",
    "/zh/Wikinder",
  ]);
  // The current language stands in the panel as text.
  await expect(panel).toContainText("English");
});

test("the contents drawer opens over a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 800 });
  await page.goto("/Wikinder.html");
  await page.locator('article header h1 button[aria-label="Contents"]').click();
  await expect(page.locator("[data-drawer-popup]")).toBeVisible();
});
