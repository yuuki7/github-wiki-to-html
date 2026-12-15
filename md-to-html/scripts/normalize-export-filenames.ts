// Gives exported page files the names a static host looks up. A host percent-decodes a request once
// and matches a file, so a page's file must carry the slug itself; Next.js escapes path delimiters
// instead (slug A?B exports as A%3FB.html, which no request decodes to). Renames the page's .html
// and .txt files to the slug, refusing to overwrite a file that is not itself being renamed.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { walkFiles } from "../src/platform/files.ts";

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const mdDir = path.join(rootDir, "..", "data", "md");
const outDir = path.join(rootDir, "out");

// The escaping Next.js applies to a dynamic segment in a static path
// (escapePathDelimiters with escapeEncoded): "/", "#", "?" and "\\", plus a
// literal percent sequence that already spells one of them.
const escapeSegment = (segment: string): string =>
  segment.replace(/[/\\#?]|%(?:2f|23|3f|5c)/giu, (char: string) => encodeURIComponent(char));

/**
 * The rename map: each escaped export name to the slug it stands for.
 * Two slugs escaping to one name, case aside (one file on a
 * case-insensitive filesystem), are refused, never silently overwritten.
 * @param slugs - The page slugs, from the converted Markdown.
 * @returns Escaped name to slug, for the slugs escaping changes.
 */
export const buildRenames = (slugs: Iterable<string>): Map<string, string> => {
  const renames = new Map<string, string>();
  const byFoldedName = new Map<string, string>();
  for (const slug of slugs) {
    const escaped = escapeSegment(slug);
    if (escaped === slug) {
      continue;
    }
    const seen = byFoldedName.get(escaped.toLowerCase());
    if (seen !== undefined && seen !== slug) {
      throw new Error(`normalize-export-filenames: ${seen} and ${slug} both escape to ${escaped}`);
    }
    byFoldedName.set(escaped.toLowerCase(), slug);
    renames.set(escaped, slug);
  }
  return renames;
};

const main = (): void => {
  // Slugs from the converted Markdown's language directories.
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
  const renames = buildRenames(slugs);

  // Page files under those names, matched by basename anywhere in the export except _next and assets
  // directories, whose file names are not slugs.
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
};

// Run only as the build step it is; the test imports the map builder.
if (
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
