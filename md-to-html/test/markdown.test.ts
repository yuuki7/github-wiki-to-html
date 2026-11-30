import assert from "node:assert/strict";
import test from "node:test";
import type { Root, RootContent } from "hast";
import { processMarkdown } from "../lib/markdown.ts";

const textOf = (node: Root | RootContent): string => {
  if (node.type === "text") return node.value;
  if ("children" in node) return node.children.map(textOf).join("");
  return "";
};

test("processMarkdown converts dashes, ellipsis, and quotes", async () => {
  const cases: [string, string][] = [
    ["a---b -- c...", "a—b – c…"],
    ['"hello"', "“hello”"],
    ["it's 'fine'", "it’s ‘fine’"],
    // retext-smartypants reads a quote after a word character as a
    // closing quote; Japanese prose has no spaces, so an opening
    // quote inside it is read as closing too. The old hand-written
    // converter opened it. The standard library's known
    // difference, recorded here on purpose.
    ["日本語\"English\"テスト", "日本語”English”テスト"],
  ];
  for (const [input, expected] of cases) {
    const { tree } = await processMarkdown(input, process.cwd());
    assert.equal(textOf(tree), expected);
  }
});

test("processMarkdown extracts h2-h6 headings and skips h1", async () => {
  const md = [
    "# Top Title",
    "",
    "## First Section",
    "",
    "### Subsection",
    "",
    "Body text.",
  ].join("\n");

  const result = await processMarkdown(md, process.cwd());
  assert.deepEqual(result.headings, [
    { depth: 2, slug: "first-section", text: "First Section" },
    { depth: 3, slug: "subsection", text: "Subsection" },
  ]);
});
