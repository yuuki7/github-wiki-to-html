import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { parse } from "parse5";
import { fixturePrecondition } from "./fixture-pages.ts";

interface Node {
  tagName?: string;
  nodeName?: string;
  value?: string;
  childNodes?: Node[];
}

// The served form of GitHub's code-math, $`...`$: the
// backticks are spent by the Markdown code span, and what
// reaches the page is a code element outside any pre with
// a text "$" standing on each side of it — the exact shape
// the configuration's findCodeMath looks for.
const hasCodeMath = (node: Node, inPre = false): boolean => {
  const children = node.childNodes ?? [];
  const here = inPre || node.tagName === "pre";
  if (!here) {
    for (let i = 1; i + 1 < children.length; i += 1) {
      const before = children[i - 1]!;
      const code = children[i]!;
      const after = children[i + 1]!;
      if (
        code.tagName === "code" &&
        before.nodeName === "#text" &&
        after.nodeName === "#text" &&
        (before.value ?? "").endsWith("$") &&
        (after.value ?? "").startsWith("$")
      ) {
        return true;
      }
    }
  }
  return children.some((child) => hasCodeMath(child, here));
};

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

test("mathematics is typeset in the Euler font, code-math included", async ({ page }) => {
  const unserved: string[] = [];
  await page.route("https://cdn.jsdelivr.net/npm/**", async (route) => {
    const rel = new URL(route.request().url()).pathname.replace(/^\/npm\//u, "");
    // The CDN path maps to the installed package's file:
    // mathjax@4.1.3/startup.js -> node_modules/mathjax/startup.js
    // @mathjax/<pkg>@4.1.3/<file> -> node_modules/@mathjax/<pkg>/<file>
    const match = rel.match(/^(?<pkg>@[^/]+\/[^@/]+|[^@/]+)@[^/]+\/(?<rest>.+)$/u);
    const file =
      match?.groups === undefined
        ? null
        : path.join(process.cwd(), "node_modules", match.groups.pkg!, match.groups.rest!);
    if (file === null || !fs.existsSync(file)) {
      unserved.push(rel);
      await route.abort();
      return;
    }
    await route.fulfill({
      body: fs.readFileSync(file),
      contentType: CONTENT_TYPES[path.extname(file)] ?? "application/octet-stream",
    });
  });

  // A page written in the code form of GitHub's math
  // syntax, $`...`$: the form the shell's own configuration
  // teaches MathJax to read. In the served HTML the form
  // has become what findCodeMath looks for — a code element
  // outside any pre, carrying TeX. That the page carries
  // such mathematics is the fixture's part of the bargain
  // (see fixture-pages.ts); check it on the served HTML
  // before anything is typeset.
  const served = await page.request.get("/Ultimate-math-formulas");
  fixturePrecondition(
    hasCodeMath(parse(await served.text())),
    "/Ultimate-math-formulas",
    "carry mathematics in GitHub's code form, $`...`$",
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

  expect(unserved, "every CDN request served from the pinned packages").toEqual([]);
  expect(result.containers).toBeGreaterThan(0);
  expect(result.leftoverCodeMath).toBe(false);
  // The Euler extension's glyphs, in the Euler face: NE is
  // the extension's own naming for its font.
  expect(result.eulerGlyphFont).toContain("MJX-NE");
  expect(result.eulerFontLoaded).toBe(true);
});
