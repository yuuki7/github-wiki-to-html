import assert from "node:assert/strict";
import { test } from "vitest";
import {
  escapeCell,
  parseRow,
  splitCells,
  renderTableLine,
  type WikiMetaRow,
} from "../../lib/meta/row.ts";
import { loadMeta } from "../../lib/meta/table.ts";
import { resolveRedirectRows } from "../../lib/meta/redirects.ts";
import { getSortDate, getWrittenLanguage } from "../../lib/meta/write.ts";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const row = (values: Partial<WikiMetaRow> & { slug: string }): WikiMetaRow => ({
  title: values.slug,
  author: "",
  creationDate: "",
  modifiedDate: "",
  language: "",
  redirectTo: null,
  label: "",
  ...values,
});

test("a cell round-trips through its escapes", () => {
  assert.equal(escapeCell("O-|Chan"), "O-\\|Chan");
  assert.equal(escapeCell("back\\slash"), "back\\\\slash");
  assert.equal(escapeCell("two\nlines"), "two lines");
  const line = renderTableLine(["[[Title]]", "O-|Chan", "", "", "ja", ""]);
  assert.deepEqual(splitCells(line), ["[[Title]]", "O-|Chan", "", "", "ja", ""]);
});

test("a table line is not a row: headers, separators and blanks are skipped", () => {
  assert.equal(
    parseRow("| title | author | creation_date | modified_date | language | redirect_to | label |"),
    null,
  );
  assert.equal(parseRow("| --- | --- | --- | --- | --- | --- |"), null);
  assert.equal(parseRow("|  |"), null);
  assert.equal(parseRow(""), null);
});

test("a row is read into its fields, redirect included", () => {
  const parsed = parseRow(
    "| [[Old name]] | t | 2024-01-01T00:00:00Z | 2024-01-02T00:00:00Z | ja | [[New name]] | |",
  );
  assert.deepEqual(parsed, {
    slug: "Old-name",
    title: "Old name",
    author: "t",
    creationDate: "2024-01-01T00:00:00Z",
    modifiedDate: "2024-01-02T00:00:00Z",
    language: "ja",
    redirectTo: "New name",
    label: "",
  });
});

test("a broken row fails, naming the reason and the line", () => {
  assert.throws(() => parseRow("| [[A]] | t |", 3), /too few cells \(line 3\)/u);
  assert.throws(
    () => parseRow("| [[A]] | a | b | c | d | e | f | g |", 4),
    /extra cell\(s\) \(line 4\)/u,
  );
  assert.throws(() => parseRow("| A | a | b | c | d | | |"), /without a \[\[Title\]\] cell/u);
  assert.throws(() => parseRow("| [[]] | a | b | c | d | | |"), /empty \[\[\]\] cell/u);
  assert.throws(
    () => parseRow("| [[A]] | a | b | c | d | no-target | |"),
    /without a \[\[Title\]\] target/u,
  );
  assert.throws(() => parseRow("| [[A]] | a | b | c | d | [[]] | |"), /empty \[\[\]\] target/u);
});

test("a stored file with a duplicate row is refused", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "meta-"));
  try {
    const metaFile = path.join(dir, "META.md");
    fs.writeFileSync(
      metaFile,
      "| title | author | creation_date | modified_date | language | redirect_to | label |\n" +
        "| --- | --- | --- | --- | --- | --- | --- |\n" +
        "| [[Same]] | a | b | c | en | | |\n" +
        "| [[Same]] | a | b | c | en | | |\n",
    );
    assert.throws(() => loadMeta(metaFile), /duplicate row for \[\[Same\]\] on line 4/u);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a redirect's empty language cell is filled from its target on load", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "meta-"));
  try {
    const metaFile = path.join(dir, "META.md");
    fs.writeFileSync(
      metaFile,
      "| title | author | creation_date | modified_date | language | redirect_to | label |\n" +
        "| --- | --- | --- | --- | --- | --- | --- |\n" +
        "| [[New name]] | t | 2024-01-01T00:00:00Z | 2024-01-01T00:00:00Z | ja | | |\n" +
        "| [[Old name]] | | | | | [[New name]] | |\n",
    );
    assert.equal(loadMeta(metaFile).get("Old-name")?.language, "ja");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a redirect writes its language only when it differs from its target's", () => {
  const rows = new Map<string, WikiMetaRow>([
    ["New", row({ slug: "New", title: "New", language: "ja" })],
    ["Same", row({ slug: "Same", title: "Same", language: "ja", redirectTo: "New" })],
    ["Other", row({ slug: "Other", title: "Other", language: "en", redirectTo: "New" })],
  ]);
  assert.equal(getWrittenLanguage(rows.get("Same")!, rows), "");
  assert.equal(getWrittenLanguage(rows.get("Other")!, rows), "en");
  // getSortDate falls through to the target here: the redirect's own
  // creationDate is empty, so ignoring a stated one is not pinned.
  rows.get("New")!.creationDate = "2025-01-01T00:00:00Z";
  assert.equal(getSortDate(rows.get("Same")!, rows), "2025-01-01T00:00:00Z");
});

test("a redirect chain is flattened onto its article", () => {
  const rows = new Map<string, WikiMetaRow>([
    ["A", row({ slug: "A", title: "A", redirectTo: "B" })],
    ["B", row({ slug: "B", title: "B", redirectTo: "C" })],
    ["C", row({ slug: "C", title: "C" })],
  ]);
  resolveRedirectRows(rows);
  assert.equal(rows.get("A")?.redirectTo, "C");
  assert.equal(rows.get("B")?.redirectTo, "C");
});

test("a redirect cycle or a dangling target fails", () => {
  assert.throws(
    () =>
      resolveRedirectRows(
        new Map([
          ["A", row({ slug: "A", title: "A", redirectTo: "B" })],
          ["B", row({ slug: "B", title: "B", redirectTo: "A" })],
        ]),
      ),
    /redirect cycle at \[\[A\]\]/u,
  );
  assert.throws(
    () =>
      resolveRedirectRows(new Map([["A", row({ slug: "A", title: "A", redirectTo: "Nowhere" })]])),
    /redirects to \[\[Nowhere\]\], which has no row/u,
  );
});

test("a label is any alphanumeric/underscore word; only its form is checked", () => {
  const line = (label: string): string =>
    `| [[Foo]] | t | 2024-01-01T00:00:00Z | 2024-01-01T00:00:00Z | ja | | ${label} |`;
  assert.equal(parseRow(line("unlisted"))?.label, "unlisted");
  assert.equal(parseRow(line("unpublished"))?.label, "unpublished");
  assert.equal(parseRow(line(""))?.label, "");
  for (const label of ["draft", "Unlisted", "x", "my_label2"]) {
    assert.equal(parseRow(line(label))?.label, label, label);
  }
  for (const label of ["un listed", "unlisted,unpublished", "a-b", "ラベル"]) {
    assert.throws(() => parseRow(line(label), 7), /malformed label .*\(line 7\)/u, label);
  }
});
