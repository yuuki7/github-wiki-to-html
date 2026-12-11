// Export snapshot check over every built .html file, against local,
// uncommitted snapshots. Capture with pnpm exec nx test-snapshot-update
// before an output-preserving change; compare after with pnpm exec nx
// test-snapshot (CI mode: a page without a snapshot fails).

import fs from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { canonicalPage } from "./canonical.ts";

const outDir = path.join(import.meta.dirname, "..", "..", "out");
const snapshotDir = path.join(import.meta.dirname, "__snapshots__");

const filesUnder = (dir: string, suffix: string, base = dir): string[] => {
  const files: string[] = [];
  for (const name of fs.readdirSync(dir)) {
    const entry = path.join(dir, name);
    if (fs.statSync(entry).isDirectory()) {
      files.push(...filesUnder(entry, suffix, base));
    } else if (name.endsWith(suffix)) {
      files.push(path.relative(base, entry));
    }
  }
  return files.sort();
};

if (!fs.existsSync(path.join(outDir, "index.html"))) {
  throw new Error(
    "out/index.html does not exist: the site has not been " +
      "built. Run `pnpm exec nx build` first, then this check.",
  );
}

const pages = filesUnder(outDir, ".html");

for (const page of pages) {
  test(`exported page ${page}`, async () => {
    const raw = fs.readFileSync(path.join(outDir, page), "utf8");
    await expect(canonicalPage(raw)).toMatchFileSnapshot(path.join(snapshotDir, `${page}.txt`));
  });
}

test("no snapshot outlives the page it belongs to", () => {
  const stored = fs.existsSync(snapshotDir) ? filesUnder(snapshotDir, ".txt") : [];
  const expected = new Set(pages.map((page) => `${page}.txt`));
  const stale = stored.filter((file) => !expected.has(file));
  expect(stale).toEqual([]);
});
