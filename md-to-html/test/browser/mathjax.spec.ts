import { expect, test } from "@playwright/test";
import { parse } from "parse5";
import { fixturePrecondition } from "./fixture-pages.ts";

interface Node {
  tagName?: string;
  nodeName?: string;
  value?: string;
  childNodes?: Node[];
}

// Inline dollar math in the served HTML: a text node holding $...$, outside
// code and pre, which is what MathJax reads.
const hasInlineMath = (node: Node, inCode = false): boolean => {
  const children = node.childNodes ?? [];
  const here = inCode || node.tagName === "pre" || node.tagName === "code";
  if (!here && node.nodeName === "#text" && /\$[^$\n]+\$/u.test(node.value ?? "")) {
    return true;
  }
  return children.some((child) => hasInlineMath(child, here));
};

// Typesetting end to end: local MathJax (pinned in devDependencies), its
// config, the post-hydration pass, and the Euler font.

test("mathematics is typeset in the Euler font", async ({ page }) => {
  // Requests to cdn.jsdelivr.net are recorded and refused: MathJax must
  // come from the site itself.
  const cdnRequests: string[] = [];
  await page.route("https://cdn.jsdelivr.net/**", async (route) => {
    cdnRequests.push(route.request().url());
    await route.abort();
  });

  // Math presence is the fixture's part (see the fixture manifest).
  const served = await page.request.get("/Ultimate-math-formulas");
  fixturePrecondition(
    hasInlineMath(parse(await served.text())),
    "/Ultimate-math-formulas",
    "carry inline dollar math, $...$",
  );
  await page.goto("/Ultimate-math-formulas");
  await page.waitForFunction(
    () => document.querySelectorAll("mjx-container").length > 0,
    undefined,
    { timeout: 30_000 },
  );
  await page.evaluate(() => document.fonts.ready);

  const result = await page.evaluate(() => {
    const article = document.querySelector(".prose");
    const eulerGlyph = document.querySelector('mjx-container [class*="NE-"]');
    return {
      containers: document.querySelectorAll("mjx-container").length,
      leftoverCodeMath: article?.textContent?.includes("$`") ?? true,
      eulerGlyphFont: eulerGlyph ? getComputedStyle(eulerGlyph).fontFamily : null,
      eulerFontLoaded: [...document.fonts].some(
        (font) => font.family === "MJX-NE-N" && font.status === "loaded",
      ),
    };
  });

  expect(cdnRequests, "no MathJax request leaves the site for a CDN").toEqual([]);
  expect(result.containers).toBeGreaterThan(0);
  expect(result.leftoverCodeMath).toBe(false);
  // Euler glyphs carry the extension's MJX-NE-* font family names.
  expect(result.eulerGlyphFont).toContain("MJX-NE");
  expect(result.eulerFontLoaded).toBe(true);
});
