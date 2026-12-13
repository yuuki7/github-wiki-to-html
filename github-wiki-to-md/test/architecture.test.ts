import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "vitest";
import { fileURLToPath } from "node:url";

// The repository's layering: the module (`github-wiki-to-md/`) reaches nothing
// in the site (`md-to-html/`), the site reaches the module only through its
// package entries, and one module names data/site.json.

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
const moduleDir = path.join(repoRoot, "github-wiki-to-md");
const sourceDirs = ["github-wiki-to-md", "md-to-html/scripts", "md-to-html/src"].map((dir) =>
  path.join(repoRoot, dir),
);
const allSourceFiles = sourceDirs.flatMap(collectTsFiles);
const siteFiles = allSourceFiles.filter((file) => !relative(file).startsWith("github-wiki-to-md"));

test("only the applications' boundaries import data/site.json directly", () => {
  // The site's language module and the wiki CLI's metadata reader: never a
  // library module.
  const allowed = new Set([
    path.join(repoRoot, "md-to-html", "src", "site-language.ts"),
    path.join(repoRoot, "github-wiki-to-md", "bin", "github-wiki-to-md.ts"),
  ]);
  for (const file of allSourceFiles) {
    if (!allowed.has(file)) {
      assert.ok(
        !/from\s+["'][^"']*site\.json["']/u.test(read(file)),
        `${relative(file)} must reach site.json through its application boundary, not inside a library`,
      );
    }
  }
});

test("client components do not import node builtins or server-only modules", () => {
  const serverOnlyModules = [
    // The site's data and rendering modules.
    "content",
    "markdown",
    "routes",
    "sitemap",
    "page-data",
    "article-page-data",
    "home-page-data",
    "render-entry",
    "render-article",
    "site-config",
    // The module's repository, metadata and schema work.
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

test("the module is self-contained: it never imports the site", () => {
  // The module builds on nothing of the site's. A module file that
  // reaches into md-to-html/ would make the future package depend on
  // this application.
  for (const file of collectTsFiles(moduleDir)) {
    assert.ok(
      !/from\s+["'][^"']*(?:md-to-html|components|app)\//u.test(read(file)),
      `${relative(file)} must not import from the site`,
    );
  }
});

test("the site reaches the module only through its package entries", () => {
  // `@wikinder/github-wiki` is the converter's API and
  // `@wikinder/github-wiki/schema` is the interchange format's. Any
  // other subpath is the module's own business.
  const allowedSubpaths = new Set(["", "format", "schema"]);
  for (const file of siteFiles) {
    for (const match of read(file).matchAll(
      /from\s+["']@wikinder\/github-wiki(?:\/([^"']+))?["']/gu,
    )) {
      const subpath = match[1] ?? "";
      assert.ok(
        allowedSubpaths.has(subpath),
        `${relative(file)} imports @wikinder/github-wiki/${subpath}: the module's entries are its root, format and schema`,
      );
    }
  }
});
