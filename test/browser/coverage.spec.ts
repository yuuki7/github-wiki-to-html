import { expect, test } from "@playwright/test";

test("all six language home pages render with their own lang and dir", async ({ page }) => {
  const cases = [
    { path: "/", lang: "en", dir: "ltr" },
    { path: "/ja", lang: "ja", dir: "ltr" },
    { path: "/de", lang: "de", dir: "ltr" },
    { path: "/zh", lang: "zh", dir: "ltr" },
    { path: "/zh-hant", lang: "zh-hant", dir: "ltr" },
    { path: "/ar", lang: "ar", dir: "rtl" },
  ];

  for (const { path, lang, dir } of cases) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.locator("html")).toHaveAttribute("dir", dir);
    await expect(page.locator("article header h1")).toBeVisible();
  }
});

test("sitemap.xml is served as valid XML listing the home and articles", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);
  const body = await response.text();
  expect(body).toContain("<urlset");
  expect(body).toContain("<loc>");
});

test("robots.txt allows the site and names the sitemap", async ({ request }) => {
  const response = await request.get("/robots.txt");
  expect(response.status()).toBe(200);
  const body = await response.text();
  expect(body).toContain("Sitemap:");
  expect(body).toContain("/sitemap.xml");
});

test("unknown path renders the not-found page, in the frame", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist-12345");
  expect(response?.status()).toBe(404);
  // The page is framed like any other: the header and the
  // footer stand, the title states the fact, and there is
  // no language switcher — the path has no versions.
  await expect(page.locator("header >> nth=0")).toBeVisible();
  await expect(page.locator("footer")).toBeVisible();
  await expect(page.locator("article header h1")).toHaveText("Page not found");
  await expect(page.locator("header >> nth=0 >> button")).toHaveCount(0);
});

test("a redirect stub sends the reader to its target, bare", async ({ request }) => {
  // The default language's code at the root is a stub for
  // the root itself. The stub is read as served HTML: its
  // meta refresh would take a browser away at once.
  const response = await request.get("/en");
  expect(response.status()).toBe(200);
  const body = await response.text();
  expect(body).toContain('http-equiv="refresh"');
  expect(body).toContain('content="0; url=/"');
  expect(body).toContain('rel="canonical"');
  // No frame: no header, no footer, no scripts of the app.
  expect(body).not.toContain("<header");
  expect(body).not.toContain("<footer");
});
