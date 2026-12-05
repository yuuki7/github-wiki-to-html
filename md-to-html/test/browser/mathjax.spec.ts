import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

// Mathematics typesetting, end to end: the shell's scripts,
// the configuration, the typeset pass after hydration, and
// the Euler font — a requirement of the site, not a
// preference. The library itself comes from a CDN in
// production; a formal test must not depend on a third
// party being up, so the CDN's answers are served here
// from the same packages, pinned in devDependencies at the
// versions the shell loads. The startup script is
// integrity-pinned in the shell, and the local copy is
// byte-identical, so the pin is exercised too. When the
// shell's MathJax version moves, the pins move with it.

const CONTENT_TYPES: Record<string, string> = {
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".json": "application/json",
  ".css": "text/css",
};

test("mathematics is typeset in the Euler font, code-math included", async ({
  page,
}) => {
  const unserved: string[] = [];
  await page.route("https://cdn.jsdelivr.net/npm/**", async (route) => {
    const rel = new URL(route.request().url()).pathname.replace(
      /^\/npm\//,
      "",
    );
    // mathjax@4.1.2/startup.js -> node_modules/mathjax/startup.js
    // @mathjax/<pkg>@4.1.2/<file> -> node_modules/@mathjax/<pkg>/<file>
    const match = rel.match(/^(@[^/]+\/[^@/]+|[^@/]+)@[^/]+\/(.+)$/);
    const file = match
      ? path.join(process.cwd(), "node_modules", match[1]!, match[2]!)
      : null;
    if (file === null || !fs.existsSync(file)) {
      unserved.push(rel);
      await route.abort();
      return;
    }
    await route.fulfill({
      body: fs.readFileSync(file),
      contentType:
        CONTENT_TYPES[path.extname(file)] ?? "application/octet-stream",
    });
  });

  // A page written in the code form of GitHub's math
  // syntax, $`...`$: the form the shell's own configuration
  // teaches MathJax to read.
  await page.goto("/Ultimate-math-formulas");
  await page.waitForFunction(
    () => document.querySelectorAll("mjx-container").length > 0,
    undefined,
    { timeout: 30_000 },
  );
  await page.evaluate(() => document.fonts.ready);

  const result = await page.evaluate(() => {
    const article = document.querySelector(".article__main");
    const eulerGlyph = document.querySelector(
      'mjx-container [class*="NE-"]',
    );
    return {
      containers: document.querySelectorAll("mjx-container").length,
      leftoverCodeMath: article?.textContent?.includes("$`") ?? true,
      eulerGlyphFont: eulerGlyph
        ? getComputedStyle(eulerGlyph).fontFamily
        : null,
      eulerFontLoaded: [...document.fonts].some(
        (font) => font.family === "MJX-NE-N" && font.status === "loaded",
      ),
    };
  });

  expect(unserved, "every CDN request served from the pinned packages").toEqual(
    [],
  );
  expect(result.containers).toBeGreaterThan(0);
  expect(result.leftoverCodeMath).toBe(false);
  // The Euler extension's glyphs, in the Euler face: NE is
  // the extension's own naming for its font.
  expect(result.eulerGlyphFont).toContain("MJX-NE");
  expect(result.eulerFontLoaded).toBe(true);
});
