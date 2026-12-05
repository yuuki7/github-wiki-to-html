import { expect, test, type Page } from "@playwright/test";

// The article body's baseline, against fixtures. page.css
// states the standard values for the elements Markdown
// produces — the heading scale, the quotation's rule, the
// thematic break, the image that must not overflow —
// whether or not the test wiki happens to contain such an
// element today. A corpus page is the wrong fixture for
// these: the wiki is a test corpus, and the presence or
// absence of a construct in it says nothing about the
// stylesheet's contract. So each test stands the element
// up itself, in a document that links the real stylesheet
// and gives the element the article body's own nesting.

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
        '<link rel="stylesheet" href="/assets/css/page.css">',
        "</head><body>",
        `<div class="article__main">${body}</div>`,
        "</body></html>",
      ].join(""),
    }),
  );
  await page.goto("/article-fixture");
};

const computed = async (
  page: Page,
  selector: string,
  property: string,
): Promise<string> =>
  page.evaluate(
    ({ selector, property }) => {
      const element = document.querySelector(selector);
      if (element === null) throw new Error(`no element matches ${selector}`);
      return getComputedStyle(element)[property as never] as string;
    },
    { selector, property },
  );

test("the heading scale reaches the sixth level, all at a 1.25 line height", async ({
  page,
}) => {
  await fixture(
    page,
    "<h4>Four</h4><h5>Five</h5><h6>Six</h6>",
  );
  // The root type is 18px; the scale is in em of it.
  expect(await computed(page, "h4", "fontSize")).toBe("18px");
  expect(await computed(page, "h4", "lineHeight")).toBe("22.5px");
  expect(await computed(page, "h5", "fontSize")).toBe("15.75px");
  expect(await computed(page, "h5", "lineHeight")).toBe("19.6875px");
  expect(await computed(page, "h6", "fontSize")).toBe("15.3px");
  expect(await computed(page, "h6", "lineHeight")).toBe("19.125px");
  for (const heading of ["h4", "h5", "h6"]) {
    expect(await computed(page, heading, "marginTop")).toBe("0px");
  }
});

test("a quotation is ruled at its start edge, inset by a character", async ({
  page,
}) => {
  // The rule is a quarter of the type size and the inset
  // one whole character; the fixture sets the type at
  // 32px so both come out in whole pixels — at the root's
  // 18px the quarter is 4.5px, which a browser snaps to 4
  // and the test would pin the snapping, not the rule.
  await fixture(
    page,
    '<blockquote style="font-size: 32px"><p>quoted</p>' +
      "<blockquote><p>nested</p></blockquote></blockquote>",
  );
  for (const selector of ["blockquote", "blockquote blockquote"]) {
    expect(await computed(page, selector, "borderLeftWidth")).toBe("8px");
    expect(await computed(page, selector, "borderLeftStyle")).toBe("solid");
    expect(await computed(page, selector, "borderLeftColor")).toBe(
      "rgb(208, 215, 222)",
    );
    expect(await computed(page, selector, "paddingLeft")).toBe("32px");
    expect(await computed(page, selector, "marginTop")).toBe("0px");
    expect(await computed(page, selector, "marginLeft")).toBe("0px");
  }
});

test("in a right-to-left article the quotation's rule stands at the right", async ({
  page,
}) => {
  await fixture(
    page,
    '<blockquote style="font-size: 32px"><p>quoted</p></blockquote>',
    "rtl",
  );
  expect(await computed(page, "blockquote", "borderRightWidth")).toBe("8px");
  expect(await computed(page, "blockquote", "borderLeftWidth")).toBe("0px");
  expect(await computed(page, "blockquote", "paddingRight")).toBe("32px");
  expect(await computed(page, "blockquote", "paddingLeft")).toBe("0px");
});

test("a thematic break is one hairline in the border colour", async ({
  page,
}) => {
  await fixture(page, "<p>before</p><hr><p>after</p>");
  expect(await computed(page, "hr", "borderTopWidth")).toBe("1px");
  expect(await computed(page, "hr", "borderTopStyle")).toBe("solid");
  expect(await computed(page, "hr", "borderTopColor")).toBe(
    "rgb(208, 215, 222)",
  );
  expect(await computed(page, "hr", "borderBottomWidth")).toBe("0px");
  expect(await computed(page, "hr", "marginTop")).toBe("0px");
});

test("an image wider than the column shrinks to it, keeping its shape", async ({
  page,
}) => {
  const wide = `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="1000"></svg>',
  )}`;
  const small = `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="50"></svg>',
  )}`;
  await page.setViewportSize({ width: 800, height: 900 });
  await fixture(
    page,
    `<p><img id="wide" src="${wide}" alt=""></p>` +
      `<p><img id="small" src="${small}" alt=""></p>`,
  );
  const boxes = await page.evaluate(() => {
    const read = (selector: string) => {
      const box = document.querySelector(selector)?.getBoundingClientRect();
      if (box === undefined) throw new Error(`no box for ${selector}`);
      return { width: box.width, height: box.height };
    };
    return {
      column: read(".article__main"),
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
  await fixture(
    page,
    "<details><summary>More</summary><p>Hidden words.</p></details>",
  );
  expect(await computed(page, "summary", "cursor")).toBe("pointer");
  expect(await computed(page, "details", "marginTop")).toBe("0px");
});

test("the copied word shows as a green pill, then goes", async ({ page }) => {
  await fixture(
    page,
    '<div class="expressive-code"><div class="copy">' +
      '<span aria-live="polite">Copied</span></div></div>',
  );
  const selector = ".expressive-code .copy [aria-live]";
  expect(await computed(page, selector, "opacity")).toBe("0");
  expect(await computed(page, selector, "backgroundColor")).toBe(
    "rgb(32, 134, 56)",
  );
  await page.evaluate((selector) => {
    document.querySelector(selector)?.classList.add("show");
  }, selector);
  await expect
    .poll(() => computed(page, selector, "opacity"))
    .toBe("1");
});

test("a fourth-level contents item steps in three characters", async ({
  page,
}) => {
  // The second and third depths are pinned on a corpus page
  // in layout.spec.ts; no corpus page reaches the fourth.
  await fixture(
    page,
    '<ul><li class="toc__item--depth-4">deep</li></ul>',
  );
  expect(
    await computed(page, ".toc__item--depth-4", "marginLeft"),
  ).toBe("54px");
});
