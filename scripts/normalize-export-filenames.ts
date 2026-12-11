// Gives exported page files the names a static host looks up. A host
// percent-decodes a request once and matches a file, so a page's file must
// carry the slug itself; Next.js escapes path delimiters instead (a "?" slug
// exports as "A%3FB.html", which no request decodes to). Renames the page's
// .html and .txt files to the slug, and refuses to overwrite anything else.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { walkFiles } from "../src/platform/files.ts";

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const mdDir = path.join(rootDir, "data", "md");
const outDir = path.join(rootDir, "out");

// The escaping Next.js applies to a dynamic segment in a static path
// (escapePathDelimiters with escapeEncoded): "/", "#", "?" and "\\", plus a
// literal percent sequence that already spells one of them.
const escapeSegment = (segment: string): string =>
  segment.replace(/[/\\#?]|%(?:2f|23|3f|5c)/giu, (char: string) => encodeURIComponent(char));

// Every slug the site serves, from the converted Markdown.
const slugs = new Set<string>();
for (const lang of fs.readdirSync(mdDir)) {
  const dir = path.join(mdDir, lang);
  if (fs.statSync(dir).isDirectory()) {
    for (const name of fs.readdirSync(dir)) {
      if (name.endsWith(".md")) {
        slugs.add(name.slice(0, -".md".length));
      }
    }
  }
}

// Escaped name -> slug, for the slugs the escaping changes.
const renames = new Map<string, string>();
for (const slug of slugs) {
  const escaped = escapeSegment(slug);
  if (escaped !== slug) {
    renames.set(escaped, slug);
  }
}

// The page files under those names. _next and assets are not
// pages; their file names are not slugs.
const moves: { from: string; to: string; temp?: string }[] = [];
for (const full of walkFiles(outDir, {
  skipDirectory: (name) => name === "_next" || name === "assets",
})) {
  const name = path.basename(full);
  if (!name.endsWith(".html") && !name.endsWith(".txt")) {
    continue;
  }
  const ext = name.endsWith(".html") ? ".html" : ".txt";
  const slug = renames.get(name.slice(0, -ext.length));
  if (slug) {
    moves.push({ from: full, to: path.join(path.dirname(full), slug + ext) });
  }
}

const sources = new Set(moves.map((move) => move.from));
for (const move of moves) {
  if (fs.existsSync(move.to) && !sources.has(move.to)) {
    throw new Error(`${move.to}: a file this pass does not rename is in the way`);
  }
}

// Rename in two phases so that a target name still occupied
// by another move's source is vacated before anything lands
// on it.
for (const move of moves) {
  move.temp = `${move.from}.renaming`;
  fs.renameSync(move.from, move.temp);
}
for (const move of moves) {
  if (move.temp) {
    fs.renameSync(move.temp, move.to);
  }
}
