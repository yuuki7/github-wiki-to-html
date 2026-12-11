import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "vitest";
import { fileURLToPath } from "node:url";

const mdToHtmlDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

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

const sourceDirs = ["app", "components", "lib", "scripts"].map((d) => path.join(mdToHtmlDir, d));
const allSourceFiles = sourceDirs.flatMap(collectTsFiles);

test("only lib/site-language.ts imports data/site.json directly", () => {
  const allowed = new Set([path.join(mdToHtmlDir, "lib", "site-language.ts")]);
  for (const file of allSourceFiles) {
    if (!allowed.has(file)) {
      const text = fs.readFileSync(file, "utf8");
      assert.ok(
        !/from\s+["'][^"']*site\.json["']/u.test(text),
        `${path.relative(mdToHtmlDir, file)} must import from lib/site-config or lib/site-language instead of site.json`,
      );
    }
  }
});

test("client components do not import node builtins or server-only lib modules", () => {
  const serverOnlyModules = [
    "content",
    "markdown",
    "page-schema",
    "routes",
    "sitemap",
    "page-data",
    "article-page-data",
    "home-page-data",
    "render-entry",
    "render-article",
    "site-config",
    "converter/history",
    "converter/meta",
    "converter/site",
    "converter/wiki",
  ];
  for (const file of allSourceFiles) {
    const text = fs.readFileSync(file, "utf8");
    if (/^["']use client["'];/mu.test(text)) {
      assert.ok(
        !/from\s+["']node:/u.test(text),
        `client module ${path.relative(mdToHtmlDir, file)} must not import node:*`,
      );
      for (const mod of serverOnlyModules) {
        const pattern = new RegExp(`from\\s+["'][^"']*\\/${mod}(\\.ts)?["']`, "u");
        assert.ok(
          !pattern.test(text),
          `client module ${path.relative(mdToHtmlDir, file)} must not import server module ${mod}`,
        );
      }
    }
  }
});

test("lib is the lower layer: it never imports the app's components", () => {
  // Components build on lib; a lib module that reaches into components
  // inverts the dependency and drags a view into server data code.
  for (const file of allSourceFiles) {
    const relative = path.relative(mdToHtmlDir, file);
    if (!relative.startsWith(`lib${path.sep}`)) {
      continue;
    }
    const text = fs.readFileSync(file, "utf8");
    assert.ok(
      !/from\s+["'][^"']*\/components\//u.test(text),
      `${relative} must not import from components/`,
    );
  }
});
