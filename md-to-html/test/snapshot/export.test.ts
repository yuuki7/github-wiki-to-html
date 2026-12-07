// The export snapshot check. Every page of the built site
// must match the canonical DOM captured under
// `__snapshots__/`, one file per page. The snapshots are a
// local baseline, not committed: they are captured from a
// clean build before a change whose contract is that the
// output does not change — a refactor, a dependency update,
// a framework migration — and the check run compares the
// build after the change against them. A page whose
// snapshot is missing fails the check run, so a new page
// cannot slip in unrecorded.

import fs from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { canonicalPage } from "./canonical.ts";

const outDir = path.join(import.meta.dirname, "..", "..", "out");
const snapshotDir = path.join(import.meta.dirname, "__snapshots__");

function filesUnder(dir: string, suffix: string, base = dir): string[] {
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
}

if (!fs.existsSync(path.join(outDir, "index.html"))) {
  throw new Error(
    "md-to-html/out/index.html does not exist: the site has not been " +
      "built. Run `bundle exec rake build` first, then this check.",
  );
}

const pages = filesUnder(outDir, ".html");

for (const page of pages) {
  test(`exported page ${page}`, async () => {
    const raw = fs.readFileSync(path.join(outDir, page), "utf8");
    await expect(canonicalPage(raw)).toMatchFileSnapshot(
      path.join(snapshotDir, `${page}.txt`),
    );
  });
}

test("no snapshot outlives the page it belongs to", () => {
  const stored = fs.existsSync(snapshotDir)
    ? filesUnder(snapshotDir, ".txt")
    : [];
  const expected = new Set(pages.map((page) => `${page}.txt`));
  const stale = stored.filter((file) => !expected.has(file));
  expect(stale).toEqual([]);
});
