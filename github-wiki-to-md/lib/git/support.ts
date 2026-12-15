/**
 * The history's shared pieces: the commit types, the es-git iterator
 * drain, the time and text normalizations, and the working tree's
 * confinement to the wiki root.
 * @packageDocumentation
 */

import fs from "node:fs";
import path from "node:path";

export interface WikiCommitInfo {
  /** The commit id. */
  id: string;

  /** The author's name. */
  author: string;

  /** The commit time. */
  time: Date;

  /** Generations from a root: the tie-break when commit times are equal. */
  depth: number;
}

/**
 * Commit order: time first, then ancestry depth, then the id -- so equal
 * timestamps still order a creator before its editors, deterministically.
 */
export function compareCommits(a: WikiCommitInfo, b: WikiCommitInfo): number {
  return (
    a.time.getTime() - b.time.getTime() ||
    a.depth - b.depth ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
}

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

/** An es-git iterator (no Symbol.iterator) as an array. */
export function drain<T>(iterator: Iterator<T>): T[] {
  const items: T[] = [];
  for (let next = iterator.next(); next.done !== true; next = iterator.next()) {
    items.push(next.value);
  }
  return items;
}

/** A commit time at the front matter's precision: ISO 8601, UTC, seconds. */
export function getCommitIsoTime(time: Date): string {
  return time.toISOString().replace(/\.\d{3}Z$/u, "Z");
}

/** CRLF and CR line endings as LF. */
export function normalizeText(text: string): string {
  return text.replaceAll(/\r\n?/gu, "\n");
}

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

/** A name resolved inside the wiki root, or null when it escapes. */
export function getConfinedPath(repoPath: string, name: string): string | null {
  const full = path.resolve(repoPath, name);
  return full.startsWith(`${repoPath}${path.sep}`) ? full : null;
}

/** Whether a real path stands inside the wiki's real root. */
export function isInsideWiki(repoPath: string, real: string): boolean {
  return real.startsWith(`${fs.realpathSync(repoPath)}${path.sep}`);
}
