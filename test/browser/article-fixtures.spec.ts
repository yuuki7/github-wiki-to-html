import fs from "node:fs";
import path from "node:path";
import { type Page, expect, test } from "@playwright/test";
import { rgbOf } from "./layout-helpers";
import { parse } from "parse5";

// The article body's baseline, against fixtures. The
// typography plugin states the standard values for the
// elements Markdown produces — the heading scale, the
// quotation's rule, the thematic break, the image that
// must not overflow — whether or not the test wiki
// happens to contain such an element today. A corpus page
// is the wrong fixture for these: the wiki is a test
// corpus, and the presence or absence of a construct in
// it says nothing about the design's contract. So each
// test stands the element up itself, in a document that
// links the built stylesheet — found in a built page,
// since the build names it — and gives the element the
// article body's own nesting.

const outDir = path.join(import.meta.dirname, "..", "..", "out");

const stylesheetHref = (): string => {
  const document = parse(fs.readFileSync(path.join(outDir, "Wikinder.html"), "utf8"));
  const walk = function* walk(node: unknown): Generator<{
    tagName?: string;
    attrs?: { name: string; value: string }[];
    childNodes?: unknown[];
  }> {
    if (typeof node !== "object" || node === null) {
      return;
    }
    const element = node as {
      tagName?: string;
      attrs?: { name: string; value: string }[];
      childNodes?: unknown[];
    };
    yield element;
    for (const child of element.childNodes ?? []) {
      yield* walk(child);
    }
  };
  for (const element of walk(document)) {
    if (element.tagName === "link") {
      const attrs = new Map((element.attrs ?? []).map((attr) => [attr.name, attr.value]));
      if (attrs.get("rel") === "stylesheet" && attrs.get("href") !== undefined) {
        return attrs.get("href")!;
      }
    }
  }
  throw new Error("the built site names no stylesheet");
};

const fixture = async (
  page: Page,
  body: string,
  direction: "ltr" | "rtl" = "ltr",
): Promise<void> => {
  await page.route("**/article-fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: [
        "<!doctype html>",
        `<html lang="en" dir="${direction}">`,
        '<head><meta charset="utf-8">',
        `<link rel="stylesheet" href="${stylesheetHref()}">`,
        "</head><body>",
        `<div class="prose">${body}</div>`,
        "</body></html>",
      ].join(""),
    }),
  );
  await page.goto("/article-fixture");
};

const computed = (page: Page, targetSelector: string, styleProperty: string): Promise<string> =>
  page.evaluate(
    ({ selector, property }) => {
      const element = document.querySelector(selector);
      if (element === null) {
        throw new Error(`no element matches ${selector}`);
      }
      return getComputedStyle(element)[property as never] as string;
    },
    { selector: targetSelector, property: styleProperty },
  );

test("the heading scale reaches the fourth level; the fifth and sixth stand at the body's size", async ({
  page,
}) => {
  await fixture(page, "<h4>Four</h4><h5>Five</h5><h6>Six</h6>");
  // The root type is 16px; the scale is in em of it. The
  // plugin styles headings to the fourth level; below
  // that a heading stands at the body's own size and
  // weight, in the body's line height.
  expect(await computed(page, "h4", "fontSize")).toBe("16px");
  expect(await computed(page, "h4", "lineHeight")).toBe("24px");
  expect(await computed(page, "h5", "fontSize")).toBe("16px");
  expect(await computed(page, "h5", "lineHeight")).toBe("28px");
  expect(await computed(page, "h6", "fontSize")).toBe("16px");
  expect(await computed(page, "h6", "lineHeight")).toBe("28px");
  for (const heading of ["h4", "h5", "h6"]) {
    expect(await computed(page, heading, "marginTop")).toBe("0px");
  }
});

test("a quotation is ruled at its start edge, inset by a character", async ({ page }) => {
  // The rule is a fixed quarter rem and the inset one
  // whole character of the quotation's own type; the
  // fixture sets the type at 32px so the inset comes out
  // in whole pixels, while the rule stays its fixed size.
  await fixture(
    page,
    '<blockquote style="font-size: 32px"><p>quoted</p>' +
      "<blockquote><p>nested</p></blockquote></blockquote>",
  );
  for (const selector of ["blockquote", "blockquote blockquote"]) {
    expect(await computed(page, selector, "borderLeftWidth")).toBe("4px");
    expect(await computed(page, selector, "borderLeftStyle")).toBe("solid");
    expect(await rgbOf(page, selector, "borderLeftColor")).toBe("rgb(229, 231, 235)");
    expect(await computed(page, selector, "paddingLeft")).toBe("32px");
    expect(await computed(page, selector, "marginLeft")).toBe("0px");
  }
  // The outer quotation opens the article body, so the
  // plugin's first-child rule leaves it no top margin;
  // the nested one keeps the plugin's own spacing.
  expect(await computed(page, "blockquote", "marginTop")).toBe("0px");
  expect(await computed(page, "blockquote blockquote", "marginTop")).toBe("51.2px");
});

test("in a right-to-left article the quotation's rule stands at the right", async ({ page }) => {
  await fixture(page, '<blockquote style="font-size: 32px"><p>quoted</p></blockquote>', "rtl");
  expect(await computed(page, "blockquote", "borderRightWidth")).toBe("4px");
  expect(await computed(page, "blockquote", "borderLeftWidth")).toBe("0px");
  expect(await computed(page, "blockquote", "paddingRight")).toBe("32px");
  expect(await computed(page, "blockquote", "paddingLeft")).toBe("0px");
});

test("a thematic break is one hairline in the border colour", async ({ page }) => {
  await fixture(page, "<p>before</p><hr><p>after</p>");
  expect(await computed(page, "hr", "borderTopWidth")).toBe("1px");
  expect(await computed(page, "hr", "borderTopStyle")).toBe("solid");
  expect(await rgbOf(page, "hr", "borderTopColor")).toBe("rgb(229, 231, 235)");
  expect(await computed(page, "hr", "borderBottomWidth")).toBe("0px");
  expect(await computed(page, "hr", "marginTop")).toBe("48px");
});

test("an image wider than the column shrinks to it, keeping its shape", async ({ page }) => {
  const wide = `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="1000"></svg>',
  )}`;
  const small = `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="50"></svg>',
  )}`;
  await page.setViewportSize({ width: 800, height: 900 });
  await fixture(
    page,
    `<p><img id="wide" src="${wide}" alt=""></p><p><img id="small" src="${small}" alt=""></p>`,
  );
  const boxes = await page.evaluate(() => {
    const read = (selector: string) => {
      const box = document.querySelector(selector)?.getBoundingClientRect();
      if (box === undefined) {
        throw new Error(`no box for ${selector}`);
      }
      return { width: box.width, height: box.height };
    };
    return {
      column: read(".prose"),
      wide: read("#wide"),
      small: read("#small"),
    };
  });
  expect(Math.abs(boxes.wide.width - boxes.column.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(boxes.wide.height - boxes.wide.width / 2)).toBeLessThanOrEqual(1);
  // A small image stands at its own size, unstretched.
  expect(boxes.small.width).toBe(100);
  expect(boxes.small.height).toBe(50);
});

test("a disclosure's summary invites the press", async ({ page }) => {
  await fixture(page, "<details><summary>More</summary><p>Hidden words.</p></details>");
  expect(await computed(page, "summary", "cursor")).toBe("pointer");
  expect(await computed(page, "details", "marginTop")).toBe("0px");
});

test("a fourth-level contents item steps in three steps", async ({ page }) => {
  // The second and third depths are pinned on a corpus page
  // in menus.spec.ts; no corpus page reaches the fourth.
  // The item carries the class the menu itself renders.
  await fixture(page, '<ul><li class="ms-12">deep</li></ul>');
  expect(await computed(page, "li", "marginLeft")).toBe("48px");
});
