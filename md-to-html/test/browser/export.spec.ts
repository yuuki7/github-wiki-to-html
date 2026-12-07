import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { parse } from "parse5";

// The whole export, as an invariant: every page the build
// wrote is served, and every served page but the redirect
// stubs stands in the frame. The page-level specs pin
// behaviour on a handful of pages; this is the smoke layer
// over the rest — it reads the export's own file list, so
// a page the build gains is covered the day it appears,
// and a page that stops being framed, or stops being
// served, fails here even if no spec visits it. It works
// at the served-HTML level on purpose: scripts and
// hydration are the page specs' layer, not the smoke
// layer's.

const outDir = path.join(import.meta.dirname, "..", "..", "out");

function* htmlFiles(dir: string): Generator<string> {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "_next" && entry.name !== "assets") {
        yield* htmlFiles(full);
      }
    } else if (entry.name.endsWith(".html")) {
      yield full;
    }
  }
}

const urlFor = (file: string): string => {
  const segments = path
    .relative(outDir, file)
    .replace(/\.html$/, "")
    .split(path.sep);
  if (segments[segments.length - 1] === "index") segments.pop();
  return `/${segments.map(encodeURIComponent).join("/")}`;
};

type ElementNode = {
  tagName?: string;
  attrs?: { name: string; value: string }[];
  childNodes?: unknown[];
};

const walk = function* (node: unknown): Generator<ElementNode> {
  if (typeof node !== "object" || node === null) return;
  const element = node as ElementNode;
  yield element;
  for (const child of element.childNodes ?? []) yield* walk(child);
};

const isStub = (document: unknown): boolean =>
  [...walk(document)].some(
    (element) =>
      element.tagName === "meta" &&
      element.attrs?.some(
        (attr) => attr.name === "http-equiv" && attr.value === "refresh",
      ),
  );

const isFramed = (document: unknown): boolean =>
  [...walk(document)].some(
    (element) =>
      element.attrs?.some(
        (attr) =>
          attr.name === "class" && attr.value.split(" ").includes("header"),
      ) ?? false,
  );

test("every exported page is served, and framed unless it is a stub", async ({
  request,
}) => {
  const files = [...htmlFiles(outDir)];
  expect(files.length).toBeGreaterThan(200);

  const failures: string[] = [];
  for (const file of files) {
    const url = urlFor(file);
    const response = await request.get(url);
    if (response.status() !== 200) {
      failures.push(`${url}: served with status ${response.status()}`);
      continue;
    }
    const document = parse(await response.text());
    if (!isStub(document) && !isFramed(document)) {
      failures.push(`${url}: served without the frame`);
    }
  }
  expect(failures).toEqual([]);
});
