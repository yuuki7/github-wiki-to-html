import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vitest";
import type { Element, Root, RootContent } from "hast";
import { processMarkdown } from "../../../src/pipeline/markdown.ts";

const textOf = (node: Root | RootContent): string => {
  if (node.type === "text") {
    return node.value;
  }
  if ("children" in node) {
    return node.children.map(textOf).join("");
  }
  return "";
};

const elements = (node: Root | RootContent, tagName: string): Element[] => {
  const found: Element[] = [];
  const walk = (current: Root | RootContent): void => {
    if (current.type === "element" && current.tagName === tagName) {
      found.push(current);
    }
    if ("children" in current) {
      current.children.forEach(walk);
    }
  };
  walk(node);
  return found;
};

const ONE_PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==",
  "base64",
);

const withAssets = async (
  files: Record<string, Buffer>,
  run: (assetDir: string) => Promise<void>,
): Promise<void> => {
  const assetDir = fs.mkdtempSync(path.join(os.tmpdir(), "markdown-test-"));
  try {
    for (const [name, data] of Object.entries(files)) {
      fs.writeFileSync(path.join(assetDir, name), data);
    }
    await run(assetDir);
  } finally {
    fs.rmSync(assetDir, { recursive: true, force: true });
  }
};

test("processMarkdown converts dashes, ellipsis, and quotes", async () => {
  const cases: [string, string][] = [
    ["a---b -- c...", "a—b – c…"],
    ['"hello"', "“hello”"],
    ["it's 'fine'", "it’s ‘fine’"],
    // A quote after a word character reads as closing to
    // retext-smartypants, and Japanese prose has no spaces, so an opening
    // quote inside it closes too. Recorded on purpose: the library closes it anyway.
    ['日本語"English"テスト', "日本語”English”テスト"],
  ];
  for (const [input, expected] of cases) {
    const { tree } = await processMarkdown(input, process.cwd());
    assert.equal(textOf(tree), expected);
  }
});

test("smart punctuation does not reach into code", async () => {
  const { tree } = await processMarkdown(
    'Prose -- "quoted", and `code -- "as written"`.',
    process.cwd(),
  );
  const [code] = elements(tree, "code");
  assert.equal(textOf(code!), 'code -- "as written"');
  assert.ok(textOf(tree).includes("Prose – “quoted”"));
});

test("processMarkdown extracts h2-h6 headings and skips h1", async () => {
  const md = [
    "# Top Title",
    "",
    "## First Section",
    "",
    "### Subsection",
    "",
    "#### Fourth",
    "",
    "##### Fifth",
    "",
    "###### Sixth",
    "",
    "Body text.",
  ].join("\n");

  const result = await processMarkdown(md, process.cwd());
  assert.deepEqual(result.headings, [
    { depth: 2, slug: "first-section", text: "First Section" },
    { depth: 3, slug: "subsection", text: "Subsection" },
    { depth: 4, slug: "fourth", text: "Fourth" },
    { depth: 5, slug: "fifth", text: "Fifth" },
    { depth: 6, slug: "sixth", text: "Sixth" },
  ]);
});

test("headings give repeated titles distinct slugs and plain text", async () => {
  const md = ["## Dup", "", "## Dup", "", "## A *b* `c`"].join("\n");
  const { headings } = await processMarkdown(md, process.cwd());
  assert.deepEqual(headings, [
    { depth: 2, slug: "dup", text: "Dup" },
    { depth: 2, slug: "dup-1", text: "Dup" },
    { depth: 2, slug: "a-b-c", text: "A b c" },
  ]);
});

test("the footnotes section's heading is collected as footnote-label", async () => {
  // The contents-list selection is what leaves this heading out; the
  // pipeline's contract is that it arrives under this slug.
  const md = ["A note[^1].", "", "[^1]: the note"].join("\n");
  const { headings } = await processMarkdown(md, process.cwd());
  assert.deepEqual(headings, [{ depth: 2, slug: "footnote-label", text: "Footnotes" }]);
});

test("processMarkdown detects math only outside code blocks", async () => {
  const hasMath = async (md: string): Promise<boolean> =>
    (await processMarkdown(md, process.cwd())).hasMath;
  assert.equal(await hasMath("Plain prose."), false);
  assert.equal(await hasMath("`const x = $a$;`"), false);
  assert.equal(await hasMath("```\n$x^2$\n```"), false);
  assert.equal(await hasMath("<script>$x$</script>"), false);
  // Inline $...$, and display $$...$$ spanning lines as inline never does.
  assert.equal(await hasMath("Inline $x^2$ math."), true);
  assert.equal(await hasMath("Display $$x^2$$ math."), true);
  assert.equal(await hasMath("$$\nx^2\n$$"), true);
  assert.equal(await hasMath("A `code` here."), false);
  assert.equal(await hasMath("<style>$x$</style>"), false);
  // The backslash forms MathJax reads, reached through raw HTML:
  // Markdown eats a backslash before punctuation.
  assert.equal(await hasMath("<div>\\(x^2\\)</div>"), true);
  assert.equal(await hasMath("<div>\\[x^2\\]</div>"), true);
  // GitHub's code math, including at the very start of a body.
  assert.equal(await hasMath("Code math $`x^2`$."), true);
  assert.equal(await hasMath("$`x^2`$"), true);
  assert.equal(await hasMath("It costs $5."), false);
});

test("a table the Markdown makes is wrapped for sideways scrolling", async () => {
  const md = ["| A | B |", "| --- | --- |", "| 1 | 2 |"].join("\n");
  const { tree } = await processMarkdown(md, process.cwd());
  const wrappers = elements(tree, "div").filter((div) =>
    (div.properties?.className as string[] | undefined)?.includes("overflow-x-auto"),
  );
  assert.equal(wrappers.length, 1);
  assert.equal(wrappers[0]!.properties?.tabIndex, 0);
  assert.equal(elements(wrappers[0]!, "table").length, 1);
});

test("a table written as HTML is left as written", async () => {
  const { tree } = await processMarkdown("<table><tr><td>x</td></tr></table>", process.cwd());
  assert.equal(elements(tree, "table").length, 1);
  const wrappers = elements(tree, "div").filter((div) =>
    (div.properties?.className as string[] | undefined)?.includes("overflow-x-auto"),
  );
  assert.equal(wrappers.length, 0);
});

test("a relative image is served from the assets, at its own size", async () => {
  await withAssets({ "dot.png": ONE_PIXEL_PNG }, async (assetDir) => {
    const { tree } = await processMarkdown("![alt](dot.png)", assetDir);
    const [img] = elements(tree, "img");
    assert.equal(img!.properties?.src, "/assets/dot.png");
    assert.equal(img!.properties?.loading, "lazy");
    assert.equal(img!.properties?.decoding, "async");
    assert.equal(img!.properties?.width, 1);
    assert.equal(img!.properties?.height, 1);
  });
});

test("a missing image is still rewritten, without dimensions", async () => {
  await withAssets({}, async (assetDir) => {
    const { tree } = await processMarkdown("![alt](nope.png)", assetDir);
    const [img] = elements(tree, "img");
    assert.equal(img!.properties?.src, "/assets/nope.png");
    assert.equal(img!.properties?.width, undefined);
    assert.equal(img!.properties?.height, undefined);
  });
});

test("absolute and remote images are left as written", async () => {
  const md = ["![a](/rooted.png)", "", "![b](https://example.com/x.png)"].join("\n");
  const { tree } = await processMarkdown(md, process.cwd());
  const [rooted, remote] = elements(tree, "img");
  assert.equal(rooted!.properties?.src, "/rooted.png");
  assert.equal(rooted!.properties?.loading, undefined);
  assert.equal(remote!.properties?.src, "https://example.com/x.png");
  assert.equal(remote!.properties?.loading, undefined);
});

test("a code block is titled with its language's name", async () => {
  const { tree } = await processMarkdown(
    ["```ts", "const a = 1;", "```"].join("\n"),
    process.cwd(),
  );
  const titles = elements(tree, "span").filter((span) =>
    (span.properties?.className as string[] | undefined)?.includes("title"),
  );
  assert.deepEqual(titles.map(textOf), ["TypeScript"]);
});

test("a code block's own title wins over the language's name", async () => {
  const { tree } = await processMarkdown(
    ['```ts title="My File"', "const b = 2;", "```"].join("\n"),
    process.cwd(),
  );
  const titles = elements(tree, "span").filter((span) =>
    (span.properties?.className as string[] | undefined)?.includes("title"),
  );
  assert.deepEqual(titles.map(textOf), ["My File"]);
});

test("a plaintext block gets no title, and its code is exact", async () => {
  const body = 'plain -- "as written"';
  const { tree } = await processMarkdown(["```plaintext", body, "```"].join("\n"), process.cwd());
  const figures = elements(tree, "figure");
  assert.equal(figures.length, 1);
  const classes = figures[0]!.properties?.className as string[];
  assert.ok(!classes.includes("has-title"));
  const copy = elements(tree, "button").find(
    (button) => button.properties?.title === "Copy to clipboard",
  );
  assert.equal(copy!.properties?.dataCode, body);
});

test("a code block in an unknown language is kept as written, unhighlighted", async () => {
  // No title is given here, so the title span's fallback to the named
  // language is pinned; a titled unknown-language block is not.
  const { tree } = await processMarkdown(
    ["```no-such-language", "x = 1", "```"].join("\n"),
    process.cwd(),
  );
  const [pre] = elements(tree, "pre");
  assert.equal(pre!.properties?.dataLanguage, "no-such-language");
  assert.ok(textOf(pre!).includes("x = 1"));
  const titles = elements(tree, "span").filter((span) =>
    (span.properties?.className as string[] | undefined)?.includes("title"),
  );
  assert.deepEqual(titles.map(textOf), ["no-such-language"]);
});

test("raw HTML in the Markdown survives as elements", async () => {
  const { tree } = await processMarkdown('<div class="note">hi</div>', process.cwd());
  const [div] = elements(tree, "div");
  assert.equal(textOf(div!), "hi");
});

test("a quotation in the Markdown becomes a blockquote", async () => {
  const { tree } = await processMarkdown(
    ["> quoted words", ">", "> > nested words"].join("\n"),
    process.cwd(),
  );
  const quotes = elements(tree, "blockquote");
  assert.equal(quotes.length, 2);
  assert.match(textOf(quotes[0]!), /quoted words/u);
  assert.match(textOf(quotes[1]!), /nested words/u);
});

test("a thematic break in the Markdown becomes a rule", async () => {
  const { tree } = await processMarkdown(
    ["before", "", "---", "", "after"].join("\n"),
    process.cwd(),
  );
  assert.equal(elements(tree, "hr").length, 1);
});

test("a disclosure written as HTML keeps its summary", async () => {
  const { tree } = await processMarkdown(
    "<details><summary>More</summary><p>Hidden words.</p></details>",
    process.cwd(),
  );
  assert.equal(elements(tree, "details").length, 1);
  const [summary] = elements(tree, "summary");
  assert.equal(textOf(summary!), "More");
});

test("fourth- to sixth-level headings render with their slugs", async () => {
  const { tree } = await processMarkdown(
    ["#### Four", "", "##### Five", "", "###### Six"].join("\n"),
    process.cwd(),
  );
  for (const [tag, slug] of [
    ["h4", "four"],
    ["h5", "five"],
    ["h6", "six"],
  ] as const) {
    const [heading] = elements(tree, tag);
    assert.equal(heading!.properties?.id, slug, tag);
  }
});

test("smart punctuation does not reach into math", async () => {
  const cases: [string, string][] = [
    ["$f'(x) -- g''(x)$", "$f'(x) -- g''(x)$"],
    ["$x \\text{...}$", "$x \\text{...}$"],
    ['Prose -- "quoted", and $a -- b$ math...', "Prose – “quoted”, and $a -- b$ math…"],
    // Quotes around math still read as quotes around a word.
    ['"$x$"', "“$x$”"],
  ];
  for (const [input, expected] of cases) {
    const { tree, hasMath } = await processMarkdown(input, process.cwd());
    assert.equal(textOf(tree), expected, input);
    assert.equal(hasMath, true, input);
  }
});

test("display math inside a paragraph keeps its display delimiters", async () => {
  const { tree, hasMath } = await processMarkdown("Before $$x^2$$ after.", process.cwd());
  assert.equal(textOf(tree), "Before $$x^2$$ after.");
  assert.equal(hasMath, true);
  const block = await processMarkdown("$$\nx^2\n$$", process.cwd());
  assert.equal(textOf(block.tree), "$$x^2$$");
});

test("a page whose only math spans lines still loads MathJax", async () => {
  const { tree, hasMath } = await processMarkdown("$x +\ny$", process.cwd());
  assert.equal(textOf(tree), "$x +\ny$");
  assert.equal(hasMath, true);
});
