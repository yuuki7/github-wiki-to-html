import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "vitest";
import { fileURLToPath } from "node:url";

// The comments name files by path, and a path goes stale the moment a
// file moves. This test is the guard: every source path a comment names
// must exist. Only comment text is scanned, never code or strings, so an
// import or a URL is not mistaken for a reference.

const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const collect = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return ["node_modules", "out", ".next"].includes(entry.name) ? [] : collect(full);
    }
    return entry.name.endsWith(".ts") || entry.name.endsWith(".tsx") ? [full] : [];
  });

const scanned = [
  ...["src", "lib", "bin", "scripts", "test", ".config"].map((dir) => path.join(repoRoot, dir)),
  path.join(repoRoot, "next.config.ts"),
  path.join(repoRoot, "postcss.config.ts"),
].flatMap((entry) => (fs.statSync(entry).isDirectory() ? collect(entry) : [entry]));

const commentsOf = (text: string): string[] => {
  const comments: string[] = [];
  for (const match of text.matchAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/gu)) {
    comments.push(match[0]);
  }
  return comments;
};

// A path that starts a token (not the tail of a longer path or URL) and
// names a file: a source directory, a name, an extension.
const pathPattern =
  /(?<![\w./-])((?:src|lib|app|test|scripts|bin|\.config)\/[A-Za-z0-9_.@+~-]+(?:\/[A-Za-z0-9_.@+~-]+)*\.(?:tsx?|json|md|css|rb|mjs))/gu;

test("every source path named by a comment exists", () => {
  const missing: string[] = [];
  for (const file of scanned) {
    for (const comment of commentsOf(fs.readFileSync(file, "utf8"))) {
      for (const match of comment.matchAll(pathPattern)) {
        const named = match[1] ?? "";
        if (!fs.existsSync(path.join(repoRoot, named))) {
          missing.push(`${path.relative(repoRoot, file)}: ${named}`);
        }
      }
    }
  }
  assert.deepEqual(missing, []);
});
