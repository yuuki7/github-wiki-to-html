import assert from "node:assert/strict";
import { test } from "vitest";
import { fileURLToPath } from "node:url";
import { readEntries, specialPage } from "../../lib/pipeline/content.ts";
import type { PageEntry } from "../../lib/types.ts";

// The content layer, read from a fixture corpus committed
// beside this test: the reader's contract — which files it
// takes, in what order, and what it hands over — without
// the generated data/md/, which exists only after a build.

const fixtureDir = (name: string): string =>
  fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url));

test("readEntries reads every Markdown file, in path order, and nothing else", () => {
  const entries = readEntries(fixtureDir("md"));
  assert.deepEqual(
    entries.map((entry) => entry.filePath),
    ["en/Hello.md", "en/Home.md", "en/Old-hello.md", "ja/Hello.md"],
  );
  assert.deepEqual(
    entries.map((entry) => entry.id),
    ["en/Hello", "en/Home", "en/Old-hello", "ja/Hello"],
  );
});

test("readEntries validates front matter and carries the body", () => {
  const entries = readEntries(fixtureDir("md"));
  const hello = entries.find((entry) => entry.id === "en/Hello");
  assert.ok(hello);
  assert.equal(hello.data.kind, "article");
  assert.equal(
    hello.data.kind === "article" ? hello.data.title : null,
    "Hello",
  );
  // A YAML date arrives as a Date and is written in the
  // project's one form; a quoted string passes as written.
  assert.equal(
    hello.data.kind === "article" ? hello.data.creation_date : null,
    "2025-01-01T00:00:00Z",
  );
  assert.equal(
    hello.data.kind === "article" ? hello.data.modified_date : null,
    "2025-01-02T03:04:05Z",
  );
  assert.match(hello.body, /Hello, fixture\./);

  const translation = entries.find((entry) => entry.id === "ja/Hello");
  assert.equal(
    translation?.data.kind === "article" ? translation.data.translation : null,
    true,
  );
  assert.equal(
    translation?.data.kind === "article"
      ? translation.data.original_language
      : null,
    "en",
  );
});

test("readEntries refuses invalid front matter, naming the file", () => {
  assert.throws(
    () => readEntries(fixtureDir("md-invalid")),
    /en\/Broken\.md: invalid front matter: title:/,
  );
});

test("specialPage prefers the asked language, then the fallback", () => {
  const special = (slug: string, language: string): PageEntry => ({
    id: `${language}/${slug}`,
    filePath: `${language}/${slug}.md`,
    data: { kind: "special", title: slug, slug, language },
    body: "",
  });
  const entries = [special("_Footer", "en"), special("_Footer", "ja")];
  assert.equal(specialPage(entries, "_Footer", "ja", "en")?.id, "ja/_Footer");
  assert.equal(specialPage(entries, "_Footer", "de", "en")?.id, "en/_Footer");
  assert.equal(specialPage(entries, "_Missing", "ja", "en"), undefined);
});
