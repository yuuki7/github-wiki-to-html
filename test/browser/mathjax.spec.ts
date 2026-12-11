import { expect, test } from "@playwright/test";
import { parse } from "parse5";
import { fixturePrecondition } from "./fixture-pages.ts";

interface Node {
  tagName?: string;
  nodeName?: string;
  value?: string;
  childNodes?: Node[];
}

// The served form of GitHub code-math, $`...`$: the code span spends the
// backticks, leaving a code element outside any pre between two "$" text
// nodes -- the shape findCodeMath looks for.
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

// Mathematics typesetting, end to end: the shell's scripts, the config, the
// typeset pass after hydration and the Euler font (a requirement, not a
// preference). MathJax is served locally, pinned from devDependencies.

test("mathematics is typeset in the Euler font, code-math included", async ({ page }) => {
  // MathJax is served from the site itself, so no request may leave for a
  // CDN: one that does is a regression, recorded here and refused.
  const cdnRequests: string[] = [];
  await page.route("https://cdn.jsdelivr.net/**", async (route) => {
    cdnRequests.push(route.request().url());
    await route.abort();
  });

  // A page in GitHub's code form, $`...`$: findCodeMath's shape after the
  // code span is spent (a code element outside a pre, carrying TeX). That the
  // page carries mathematics is the fixture's part (see the fixture manifest).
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

  expect(cdnRequests, "no MathJax request leaves the site for a CDN").toEqual([]);
  expect(result.containers).toBeGreaterThan(0);
  expect(result.leftoverCodeMath).toBe(false);
  // The Euler extension's glyphs, in the Euler face: NE is
  // the extension's own naming for its font.
  expect(result.eulerGlyphFont).toContain("MJX-NE");
  expect(result.eulerFontLoaded).toBe(true);
});
