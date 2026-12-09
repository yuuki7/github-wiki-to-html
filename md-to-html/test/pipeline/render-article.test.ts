import assert from "node:assert/strict";
import { type ReactNode, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "vitest";
import type { Root } from "hast";
import { type AnchorProps, renderTree } from "../../lib/pipeline/render-article.ts";
import { renderEntry } from "../../lib/pipeline/render-entry.ts";
import type { PageEntry } from "../../lib/types.ts";

// The pipeline's output shape, pinned at its boundary: a
// processed tree becomes markup in which anchors — and only
// anchors — go through the component the caller names, and
// an entry renders to its body, its headings and its math
// flag. The anchor component is a stub here: which component
// the app passes is the app's business (SiteLink), that the
// mapping is applied is the pipeline's.

// A component stub: react/function-component-definition
// requires the declaration form for components, which
// func-style's expression form cannot also satisfy.
// oxlint-disable-next-line func-style
function StubAnchor(props: AnchorProps): ReactNode {
  return createElement("a", { href: props.href, "data-anchor": "stub" }, props.children);
}

const tree: Root = {
  type: "root",
  children: [
    {
      type: "element",
      tagName: "p",
      properties: {},
      children: [
        { type: "text", value: "before " },
        {
          type: "element",
          tagName: "a",
          properties: { href: "/Some-page" },
          children: [{ type: "text", value: "a link" }],
        },
        { type: "text", value: " after" },
      ],
    },
    {
      type: "element",
      tagName: "strong",
      properties: {},
      children: [{ type: "text", value: "bold" }],
    },
  ],
};

test("renderTree renders anchors through the named component and the rest as themselves", () => {
  const html = renderToStaticMarkup(renderTree(tree, StubAnchor));
  assert.ok(html.includes('<a href="/Some-page" data-anchor="stub">a link</a>'));
  assert.ok(html.includes("<p>before "));
  assert.ok(html.includes("<strong>bold</strong>"));
});

const entry = (id: string, body: string): PageEntry => ({
  id,
  filePath: "en/Fixture.md",
  body,
  data: { kind: "special", title: "Fixture", slug: "Fixture" },
});

test("renderEntry returns the headings and the math flag of the body", async () => {
  const rendered = await renderEntry(
    entry(
      "fixture/render-entry-math",
      "# Fixture title\n\nSome text and $x^2$ math.\n\n## A section\n",
    ),
    StubAnchor,
  );
  assert.equal(rendered.hasMath, true);
  // The body's first heading is the page's title, carried
  // by the front matter; the headings are the ones below it.
  assert.deepEqual(
    rendered.headings.map(({ depth, slug, text }) => ({ depth, slug, text })),
    [{ depth: 2, slug: "a-section", text: "A section" }],
  );
  const html = renderToStaticMarkup(rendered.body);
  assert.ok(html.includes("Some text and"));
  assert.ok(html.includes("A section"));
});

test("renderEntry reports no math for a body without any", async () => {
  const rendered = await renderEntry(
    entry("fixture/render-entry-plain", "# Plain\n\nJust words.\n"),
    StubAnchor,
  );
  assert.equal(rendered.hasMath, false);
});
