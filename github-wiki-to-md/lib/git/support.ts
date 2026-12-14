/**
 * The history's shared pieces: the commit types, the es-git iterator
 * drain, and the time and text normalizations.
 * @packageDocumentation
 */

export interface WikiCommitInfo {
  /** The commit id. */
  id: string;

  /** The author's name. */
  author: string;

  /** The commit time. */
  time: Date;
}

/** The earliest and latest commits touching one page: its creation and last modification. */

/** The earliest and latest commits touching one page: its creation and last modification. */
export interface WikiCommitBounds {
  /** The oldest commit touching the page. */
  earliest: WikiCommitInfo | null;

  /** The newest commit touching the page. */
  latest: WikiCommitInfo | null;
}

export interface WikiGitIndex {
  /** Bounds by path, filled by the one history walk. */
  bounds: Map<string, WikiCommitBounds>;

  /** Rename map: current path to the name it came from. */
  renames: Map<string, string>;
}

/** A time at the front matter's precision: ISO, UTC, seconds. */
function getIsoTime(time: Date): string {
  return time.toISOString().replace(/\.\d{3}Z$/u, "Z");
}

// es-git's iterators are Iterator objects without Symbol.iterator, so
// they cannot be spread or used in for...of; this drains one.

/** An es-git iterator (no Symbol.iterator) as an array. */
export function drain<T>(iterator: Iterator<T>): T[] {
  const items: T[] = [];
  for (let next = iterator.next(); next.done !== true; next = iterator.next()) {
    items.push(next.value);
  }
  return items;
}

/** A commit time at the front matter's precision: ISO 8601, UTC, seconds. */

/** A commit time at the front matter's precision: ISO 8601, UTC, seconds. */
export const commitIsoTime = getIsoTime;

/** The wiki's git history through es-git: one walk feeds commit bounds, renames and changed paths. */

/** CRLF and CR line endings as LF. */
export function normalizeText(text: string): string {
  return text.replaceAll(/\r\n?/gu, "\n");
}

// Warns when a commit deletes and adds .md files the rename detector could not link: the shape of
// "rename and fully rewrite", whose alias must be added to META.md by hand. Diagnostics only.

/** Warns when a commit deletes and adds .md files no rename could link. */
export function warnUnlinkedRename(
  plain: readonly (readonly [string, string | null])[],
  marked: ReadonlySet<string>,
): void {
  const deleted = plain
    .filter(([status, path]) => status === "Deleted" && path?.endsWith(".md"))
    .map(([, path]) => path ?? "");
  const added = plain
    .filter(([status, path]) => status === "Added" && path?.endsWith(".md"))
    .map(([, path]) => path ?? "");
  const unmatchedDeleted = deleted.filter((path) => !marked.has(path));
  const unmatchedAdded = added.filter((path) => !marked.has(path));
  if (unmatchedDeleted.length === 0 || unmatchedAdded.length === 0) {
    return;
  }
  console.warn(
    `git could not link this rename: ${[...new Set(unmatchedAdded)].join(", ")} seems to succeed ` +
      `${[...new Set(unmatchedDeleted)].join(", ")} after a heavy rewrite; alias must be set in META.md manually`,
  );
}
