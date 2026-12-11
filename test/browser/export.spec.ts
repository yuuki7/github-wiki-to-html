import path from "node:path";
import { expect, test } from "@playwright/test";
import { parse } from "parse5";
import { htmlFiles } from "./out-files.ts";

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

const urlFor = (file: string): string => {
  const segments = path
    .relative(outDir, file)
    .replace(/\.html$/u, "")
    .split(path.sep);
  if (segments[segments.length - 1] === "index") {
    segments.pop();
  }
  return `/${segments.map(encodeURIComponent).join("/")}`;
};

interface ElementNode {
  tagName?: string;
  attrs?: { name: string; value: string }[];
  childNodes?: unknown[];
}

const walk = function* walk(node: unknown): Generator<ElementNode> {
  if (typeof node !== "object" || node === null) {
    return;
  }
  const element = node as ElementNode;
  yield element;
  for (const child of element.childNodes ?? []) {
    yield* walk(child);
  }
};

const isStub = (document: unknown): boolean =>
  [...walk(document)].some(
    (element) =>
      element.tagName === "meta" &&
      element.attrs?.some((attr) => attr.name === "http-equiv" && attr.value === "refresh"),
  );

const isFramed = (document: unknown): boolean =>
  [...walk(document)].some((element) => element.tagName === "header");

test("every exported page is served, and framed unless it is a stub", async ({ request }) => {
  // The copied third-party assets (MathJax, its font extension) carry
  // HTML of their own; they are files, not pages of the site.
  const files = [...htmlFiles(outDir)].filter((file) => {
    const relative = path.relative(outDir, file);
    return !relative.startsWith(`assets${path.sep}`) && !relative.startsWith(`_next${path.sep}`);
  });
  expect(files.length).toBeGreaterThan(200);

  const failures: string[] = [];
  for (const file of files) {
    const url = urlFor(file);
    const response = await request.get(url);
    if (response.status() === 200) {
      const document = parse(await response.text());
      if (!isStub(document) && !isFramed(document)) {
        failures.push(`${url}: served without the frame`);
      }
    } else {
      failures.push(`${url}: served with status ${response.status()}`);
    }
  }
  expect(failures).toEqual([]);
});
