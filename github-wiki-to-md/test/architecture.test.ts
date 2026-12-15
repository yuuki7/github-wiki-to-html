// The repository's layering: the module reaches nothing in the site, the
// site reaches the module only through its package entries, client code
// reaches no server-only module, and two boundaries name data/site.json.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "vitest";
import { fileURLToPath } from "node:url";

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
const siteDir = path.join(repoRoot, "md-to-html");

// The shipped sources of both projects; tests are not a layer.
const sourceDirs = [
  path.join(moduleDir, "lib"),
  path.join(moduleDir, "bin"),
  path.join(siteDir, "scripts"),
  path.join(siteDir, "src"),
];
const allSourceFiles = sourceDirs.flatMap(collectTsFiles);
const sourceFileSet = new Set(allSourceFiles);
const siteFiles = allSourceFiles.filter((file) => file.startsWith(siteDir));
const moduleFiles = allSourceFiles.filter((file) => file.startsWith(moduleDir));

interface ImportEdge {
  specifier: string;
  resolved: string | null;
  typeOnly: boolean;
}

// The module's package entries, as its package.json spells them.
const packageEntries = new Map([
  ["@wikinder/github-wiki", path.join(moduleDir, "lib", "index.ts")],
  ["@wikinder/github-wiki/format", path.join(moduleDir, "lib", "format.ts")],
  ["@wikinder/github-wiki/schema", path.join(moduleDir, "lib", "schema.ts")],
]);

const resolveSpecifier = (from: string, specifier: string): string | null => {
  const entry = packageEntries.get(specifier);
  if (entry !== undefined) {
    return entry;
  }
  if (!specifier.startsWith(".")) {
    return null;
  }
  const base = path.join(path.dirname(from), specifier);
  const candidates = [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")];
  return candidates.find((candidate) => sourceFileSet.has(candidate)) ?? null;
};

// A clause naming only types (`{ type A, type B }`) is erased, like
// `import type`; anything else carries values at runtime.
const clauseIsTypeOnly = (clause: string): boolean => {
  const trimmed = clause.trim();
  if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) {
    return false;
  }
  return trimmed
    .slice(1, -1)
    .split(",")
    .every((specifier) => specifier.trim() === "" || /^type\s/u.test(specifier.trim()));
};

const importsOf = (file: string): ImportEdge[] => {
  const edges: ImportEdge[] = [];
  const pattern =
    /(?:import|export)\s+(type\s+)?([^;"']*?)\s*from\s+["']([^"']+)["']|import\s+["']([^"']+)["']/gu;
  for (const match of read(file).matchAll(pattern)) {
    const specifier = match[3] ?? match[4] ?? "";
    edges.push({
      specifier,
      resolved: resolveSpecifier(file, specifier),
      typeOnly: match[1] !== undefined || clauseIsTypeOnly(match[2] ?? ""),
    });
  }
  return edges;
};

const importsByFile = new Map(allSourceFiles.map((file) => [file, importsOf(file)]));
const valueEdgesOf = (file: string): ImportEdge[] =>
  (importsByFile.get(file) ?? []).filter((edge) => !edge.typeOnly);

test("only the applications' boundaries name data/site.json", () => {
  // The site's language module imports it and the wiki CLI reads it by
  // path: the two boundaries, never a library module. Any quoted naming
  // counts, so an fs read cannot slip past an import-only check.
  const allowed = new Set([
    path.join(siteDir, "src", "site-language.ts"),
    path.join(moduleDir, "bin", "github-wiki-to-md.ts"),
  ]);
  const naming = /["'][^"']*site\.json["']/u;
  for (const file of allowed) {
    assert.ok(naming.test(read(file)), `${relative(file)} is expected to name site.json`);
  }
  for (const file of allSourceFiles) {
    if (!allowed.has(file)) {
      assert.ok(
        !naming.test(read(file)),
        `${relative(file)} must reach site.json through its application boundary, not inside a library`,
      );
    }
  }
});

test("client code reaches no node builtin and no server-only module", () => {
  // Server-only is derived, not listed by name: a node-builtin importer
  // and everything value-importing it in turn (git, meta, markdown,
  // page-reading, content, translations, render-entry) stays server-side.
  const nodeImporters = new Set<string>();
  for (const file of allSourceFiles) {
    if (valueEdgesOf(file).some((edge) => edge.specifier.startsWith("node:"))) {
      nodeImporters.add(file);
    }
  }
  const serverOnly = new Set(nodeImporters);
  let grew = true;
  while (grew) {
    grew = false;
    for (const file of allSourceFiles) {
      const reaches = valueEdgesOf(file).some(
        (edge) => edge.resolved !== null && serverOnly.has(edge.resolved),
      );
      if (!serverOnly.has(file) && reaches) {
        serverOnly.add(file);
        grew = true;
      }
    }
  }

  // Named on top: node-free, but server work or heavy (page-data, home
  // listing included, links, the schema's zod). Each path must exist, so
  // a rename fails here instead of going stale.
  const namedServerOnly = [
    "md-to-html/src/pipeline/links.ts",
    "md-to-html/src/pipeline/render-article.ts",
    "md-to-html/src/pipeline/expressive-code.ts",
    "md-to-html/src/routing/sitemap.ts",
    "md-to-html/src/routing/urls.ts",
    "md-to-html/src/site-config.ts",
    "md-to-html/src/page-data/article-dates.ts",
    "md-to-html/src/page-data/article-metadata.ts",
    "md-to-html/src/page-data/article-relations.ts",
    "md-to-html/src/page-data/home-listing.ts",
    "md-to-html/src/page-data/home-metadata.ts",
    "md-to-html/src/page-data/metadata-shared.ts",
    "md-to-html/src/page-data/route-metadata.ts",
    "github-wiki-to-md/lib/schema.ts",
  ].map((file) => path.join(repoRoot, file));
  for (const file of namedServerOnly) {
    assert.ok(sourceFileSet.has(file), `${relative(file)} is named server-only but does not exist`);
    serverOnly.add(file);
  }
  assert.ok(
    serverOnly.has(path.join(siteDir, "src", "pipeline", "content.ts")),
    "the derivation is expected to find the content pipeline server-only",
  );

  // Everything a client module value-imports is client code too, however
  // deep: the whole reachable set is checked, not just the entry files.
  const clientFiles = allSourceFiles.filter((file) => /^["']use client["'];/mu.test(read(file)));
  assert.ok(clientFiles.length > 0, "the site is expected to have client modules");
  for (const file of clientFiles) {
    assert.ok(
      !nodeImporters.has(file) && !namedServerOnly.includes(file),
      `client module ${relative(file)} is itself server-only`,
    );
  }
  const reachable = new Set(clientFiles);
  const queue = [...clientFiles];
  while (queue.length > 0) {
    const file = queue.pop()!;
    for (const edge of valueEdgesOf(file)) {
      assert.ok(
        !edge.specifier.startsWith("node:"),
        `client module ${relative(file)} must not import node:*`,
      );
      if (edge.resolved !== null) {
        assert.ok(
          !serverOnly.has(edge.resolved),
          `client module ${relative(file)} must not import server-only ${relative(edge.resolved)}`,
        );
        if (!reachable.has(edge.resolved)) {
          reachable.add(edge.resolved);
          queue.push(edge.resolved);
        }
      }
    }
  }
});

test("the module is self-contained: it never imports the site", () => {
  // The module builds on nothing of the site's. A module file that
  // reaches into the site would make the future package depend on this
  // application.
  assert.ok(moduleFiles.length > 0, "the module is expected to have sources");
  for (const file of moduleFiles) {
    for (const edge of importsByFile.get(file) ?? []) {
      assert.ok(
        edge.resolved === null || !edge.resolved.startsWith(siteDir),
        `${relative(file)} must not import from the site`,
      );
      assert.ok(
        !/(?:^|\/)(?:md-to-html|components|app)\//u.test(edge.specifier),
        `${relative(file)} must not import from the site`,
      );
    }
  }
});

test("the site reaches the module only through its package entries", () => {
  // The root entry is the converter's API, format the shared vocabulary
  // and schema the interchange format's. Any other subpath, and any
  // relative reach into the module, is the module's own business.
  const allowedSubpaths = new Set(["", "format", "schema"]);
  for (const file of siteFiles) {
    for (const edge of importsByFile.get(file) ?? []) {
      const entry = /^@wikinder\/github-wiki(?:\/([^"']+))?$/u.exec(edge.specifier);
      if (entry) {
        const subpath = entry[1] ?? "";
        assert.ok(
          allowedSubpaths.has(subpath),
          `${relative(file)} imports @wikinder/github-wiki/${subpath}: the module's entries are its root, format and schema`,
        );
      }
      assert.ok(
        !edge.specifier.startsWith(".") ||
          edge.resolved === null ||
          !edge.resolved.startsWith(moduleDir),
        `${relative(file)} reaches into the module by relative path: use its package entries`,
      );
    }
  }
});
