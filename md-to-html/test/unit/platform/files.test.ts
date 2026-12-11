import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vitest";
import { walkFiles } from "../../../src/platform/files.ts";

const tree = (): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "walk-files-"));
  for (const file of ["b.md", "c.md", "a/z.md", "a/b.txt", "a/deep/x.png"]) {
    const full = path.join(dir, file);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, file);
  }
  return dir;
};

test("walkFiles yields every file, depth first, in sorted path order", () => {
  const dir = tree();
  try {
    assert.deepEqual(
      walkFiles(dir).map((file) => path.relative(dir, file)),
      ["a/b.txt", "a/deep/x.png", "a/z.md", "b.md", "c.md"],
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("walkFiles does not enter a skipped directory", () => {
  const dir = tree();
  try {
    assert.deepEqual(
      walkFiles(dir, { skipDirectory: (name) => name === "a" }).map((file) =>
        path.relative(dir, file),
      ),
      ["b.md", "c.md"],
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
