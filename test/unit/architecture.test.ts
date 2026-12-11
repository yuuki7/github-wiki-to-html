import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "vitest";
import { fileURLToPath } from "node:url";

// The layering, enforced: the converter module reaching nothing in the site;
// the site reaching it only through its public entries; client components
// kept off server-only modules; one direct importer of the site metadata.

const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const collectTsFiles = (dir: string): string[] => {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name !== "node_modules" && entry.name !== ".next" && entry.name !== "out") {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...collectTsFiles(full));
      } else if (/\.(?:ts|tsx)$/u.test(entry.name)) {
        files.push(full);
      }
    }
  }
  return files;
};

const relative = (file: string): string => path.relative(repoRoot, file);
const read = (file: string): string => fs.readFileSync(file, "utf8");
const sourceDirs = ["bin", "lib", "scripts", "src"].map((dir) => path.join(repoRoot, dir));
const allSourceFiles = sourceDirs.flatMap(collectTsFiles);
const siteFiles = allSourceFiles.filter((file) => !relative(file).startsWith(`lib${path.sep}`));

test("only src/site-language.ts imports data/site.json directly", () => {
  const allowed = new Set([path.join(repoRoot, "src", "site-language.ts")]);
  for (const file of allSourceFiles) {
    if (!allowed.has(file)) {
      assert.ok(
        !/from\s+["'][^"']*site\.json["']/u.test(read(file)),
        `${relative(file)} must import from src/site-config or src/site-language instead of site.json`,
      );
    }
  }
});

test("client components do not import node builtins or server-only modules", () => {
  // Direct imports banned in client components: a hand-kept list, not every server-only
  // module. These sit on the server side (filesystem, generated content, repository work,
  // data built from them); a client import would pull that side into the browser bundle.
  const serverOnlyModules = [
    "content",
    "markdown",
    "routes",
    "sitemap",
    "article-page-data",
    "home-page-data",
    "render-entry",
    "render-article",
    "site-config",
    "schema",
    "history",
    "meta",
    "wiki",
    "site",
  ];
  for (const file of allSourceFiles) {
    const text = read(file);
    if (/^["']use client["'];/mu.test(text)) {
      assert.ok(
        !/from\s+["']node:/u.test(text),
        `client module ${relative(file)} must not import node:*`,
      );
      for (const mod of serverOnlyModules) {
        const pattern = new RegExp(`from\\s+["'][^"']*\\/${mod}(\\.ts)?["']`, "u");
        assert.ok(
          !pattern.test(text),
          `client module ${relative(file)} must not import server module ${mod}`,
        );
      }
    }
  }
});

test("the module is self-contained: lib never imports the site", () => {
  // The module builds on nothing of the site's. A lib module that
  // reaches into the site would make the future package depend on
  // this application.
  for (const file of allSourceFiles) {
    if (!relative(file).startsWith(`lib${path.sep}`)) {
      continue;
    }
    assert.ok(
      !/from\s+["'][^"']*\/(?:src|components|app)\//u.test(read(file)),
      `${relative(file)} must not import from the site`,
    );
  }
});

test("the site reaches the module only through its public entries", () => {
  // Only the converter API and the interchange schema are public entries;
  // every caller outside the module is held to them.
  const publicEntries = new Set(["github-wiki/index.ts", "github-wiki/schema.ts"]);
  for (const file of siteFiles) {
    for (const match of read(file).matchAll(/from\s+["'][^"']*\/lib\/([^"']+)["']/gu)) {
      const entry = match[1] ?? "";
      const name = `${entry.replace(/\.tsx?$/u, "")}.ts`;
      assert.ok(
        publicEntries.has(name),
        `${relative(file)} imports lib/${entry}: the module's public entries are github-wiki/index.ts and github-wiki/schema.ts`,
      );
    }
  }
});
