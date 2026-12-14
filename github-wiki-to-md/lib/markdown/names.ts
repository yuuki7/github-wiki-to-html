/**
 * The dialect's vocabulary: name indexes, URL spelling, and the pipe and
 * image readings wikilinks share.
 * @packageDocumentation
 */

import path from "node:path";

/** The URL prefix of each page, by slug, as linked from a page in one language. */
export type WikiLinkRoutes = ReadonlyMap<string, string>;

/** A wiki's names for lenient link lookup: pages and files, by exact and folded key. */

/** A wiki's names for lenient link lookup: pages and files, by exact and folded key. */
export interface WikiLinkIndex {
  /** WikiPage names by exact and folded key. */
  pages: ReadonlyMap<string, string>;

  /** Asset names by exact and folded key. */
  files: ReadonlyMap<string, string>;
}

// Elements whose contents are not markup (raw text and RCDATA): wikilinks inside them must not be
// rewritten.

/**
 * Elements whose contents are not markup (raw text and RCDATA): wikilinks inside them must not be
 * rewritten.
 */
export const rawTextElements = new Set(["script", "style", "textarea", "title"]);

const tocLiterals = new Set(["_TOC_", "__TOC__"]);

// No length cap on the tag body: gollum sets none, and the label of a piped link can legitimately
// run long. The negated class keeps the scan linear, and a match can never span lines. A body
// containing brackets is not a wikilink at all.

/**
 * No length cap on the tag body: gollum sets none, and the label of a piped link can legitimately
 * run long. The negated class keeps the scan linear, and a match can never span lines. A body
 * containing brackets is not a wikilink at all.
 */
export const wikilinkPattern = /!?\[\[([^[\]\n]+)\]\]/gu;

/** The image file extensions the wiki recognizes. */

/** The image file extensions the wiki recognizes. */
export const imageFileExtensions = ["png", "jpg", "jpeg", "gif", "webp", "svg"] as const;

const imageExtensionPattern = new RegExp(`\\.(?:${imageFileExtensions.join("|")})([?#].*)?$`, "iu");

// Folded name key: NFC first (macOS may hand out NFD), spaces to hyphens, lower-cased -- the
// lenient comparison GitHub Wiki resolves names with.

/**
 * Folded name key: NFC first (macOS may hand out NFD), spaces to hyphens, lower-cased -- the
 * lenient comparison GitHub Wiki resolves names with.
 */
function foldKey(name: string): string {
  return name.normalize("NFC").replaceAll(" ", "-").toLowerCase();
}

function buildNameIndex(names: readonly string[]): Map<string, string> {
  const index = new Map<string, string>();
  for (const name of names) {
    index.set(name, name);
    const folded = foldKey(name);
    if (!index.has(folded)) {
      index.set(folded, name);
    }
  }
  return index;
}

/**
 * The lenient name index for a wiki's pages and assets.
 * @param pageSlugs - The page names, in order.
 * @param assetNames - The asset file names.
 * @returns The lookup by exact spelling and by folded key.
 */

/**
 * The lenient name index for a wiki's pages and assets.
 * @param pageSlugs - The page names, in order.
 * @param assetNames - The asset file names.
 * @returns The lookup by exact spelling and by folded key.
 */
export function buildLinkIndex(
  pageSlugs: readonly string[],
  assetNames: readonly string[],
): WikiLinkIndex {
  return {
    pages: buildNameIndex(pageSlugs),
    files: buildNameIndex(assetNames),
  };
}

/** Exact spelling first, then the folded key. */
export function indexLookup(index: ReadonlyMap<string, string>, name: string): string | undefined {
  return index.get(name) ?? index.get(foldKey(name));
}

// Percent-encoding of one path segment. Duplicated from the site's escapeUrlPath because the
// module cannot import the site; the two must agree, or a page ends up with two URLs.

/** encodeURIComponent: the one spelling of a path segment. */
export function escapeUrlPath(value: string): string {
  return encodeURIComponent(value);
}

/** Text safe inside a Markdown link label. */
export function escapeMarkdownText(text: string): string {
  return text.replaceAll("\\", "\\\\").replaceAll("[", "\\[").replaceAll("]", "\\]");
}

// A URL as a Markdown link destination. A bare destination ends early at a space or an
// unbalanced parenthesis, and our URLs keep parentheses raw; the angle form is used only then.

/** A URL as a Markdown destination, angle-bracketed only when it must be. */
export function formatLinkDestination(url: string): string {
  if (/[\s<>]/u.test(url)) {
    return `<${url}>`;
  }
  let depth = 0;
  for (const character of url) {
    if (character === "(") {
      depth += 1;
    } else if (character === ")") {
      depth -= 1;
      if (depth < 0) {
        return `<${url}>`;
      }
    }
  }
  return depth === 0 ? url : `<${url}>`;
}

// Pipe parts of a wikilink, stripped: label then target for a link, target then options for an
// image. Trailing empty parts vanish (Ruby's split), so [[WikiPage|]] is a plain link to WikiPage, while
// [[WikiPage| ]] keeps an empty label.

/** A wikilink's pipe parts, stripped, trailing empties dropped. */
export function getPipeParts(ref: string): string[] {
  const parts = ref.split("|");
  while (parts.length > 1 && parts[parts.length - 1] === "") {
    parts.pop();
  }
  return parts.map((part) => part.trim());
}

// Gollum's post-pipe part is image options (width=100, frame...); Markdown cannot express them, so
// it becomes alt text verbatim. With no options, alt is the file name without its extension.

/** An image's target and alt: the second pipe part, or the file name. */
export function getImageParts(ref: string): [string, string] {
  const parts = getPipeParts(ref);
  if (parts.length >= 2) {
    return [parts[0] ?? "", parts[1] ?? ""];
  }
  const target = parts[0] ?? "";
  return [target, path.basename(target, path.extname(target))];
}

/** Whether a wikilink names an image, by extension alone. */
export function isImageTarget(ref: string): boolean {
  if (ref.startsWith("#")) {
    return false;
  }
  const target = ref.includes("|") ? (ref.split("|", 2)[0] ?? "").trim() : ref;
  return imageExtensionPattern.test(target);
}

/** Whether a wikilink body is a literal TOC marker, left as written. */
export function isTocLiteral(inner: string): boolean {
  return tocLiterals.has(inner);
}

// Resolves wikilinks against the wiki's name index and the rendered language's routes, either of
// which may be absent (no canonicalization, no language prefix). Carried as one object instead of
// threading the pair through every step.
