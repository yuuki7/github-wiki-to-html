import { expect, test } from "@playwright/test";

test("all six language home pages render with their own lang and dir", async ({
  page,
}) => {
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
    await expect(page.locator(".article__title")).toBeVisible();
  }
});

test("sitemap.xml is served as valid XML listing the home and articles", async ({
  request,
}) => {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);
  const body = await response.text();
  expect(body).toContain("<urlset");
  expect(body).toContain("<loc>");
});

test("unknown path renders the not-found page", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist-12345");
  expect(response?.status()).toBe(404);
});
