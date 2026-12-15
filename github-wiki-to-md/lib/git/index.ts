/**
 * The wiki's git history: one walk behind commit bounds and the rename
 * map; HEAD tree, page text and changed paths answered directly.
 * @packageDocumentation
 */

import fs from "node:fs";
import { type Repository, type Tree, type TreeEntry, openRepository } from "es-git";
import { WikiError } from "../errors.ts";
import { buildHistoryIndex, getChangedPaths } from "./walk.ts";
import {
  type WikiCommitBounds,
  type WikiCommitInfo,
  type WikiGitIndex,
  compareCommits,
  getConfinedPath,
  isInsideWiki,
  normalizeText,
} from "./support.ts";

export { getCommitIsoTime } from "./support.ts";
export type { WikiCommitBounds } from "./support.ts";

/** The wiki's git history through es-git: one walk feeds commit bounds, renames and changed paths. */
export class WikiGit {
  readonly #repo: Repository;
  readonly #head: string;

  /** The repository's working directory. */
  readonly repoPath: string;
  #index: WikiGitIndex | null = null;

  /** Names already warned about for invalid UTF-8: one warning each. */
  #warnedTexts = new Set<string>();

  private constructor(repo: Repository, head: string, repoPath: string) {
    this.#repo = repo;
    this.#head = head;
    this.repoPath = repoPath;
  }

  static async open(path: string): Promise<WikiGit> {
    const repo = await openRepository(path);
    const head = repo.head().target();
    if (!head) {
      throw new Error("HEAD does not name a commit");
    }
    return new WikiGit(repo, head, path);
  }

  /** The HEAD commit id. */
  getHeadId(): string {
    return this.#head;
  }

  /** The HEAD tree. */
  getHeadTree(): Tree {
    return this.#repo.getCommit(this.#head).tree();
  }

  /**
   * Every file in the working tree's root (the wiki is flat: no
   * subtrees). A symlink counts when its target is a file inside the
   * wiki, so the list and a page read agree about what a page is.
   */
  getRootEntries(): { name(): string }[] {
    return fs
      .readdirSync(this.repoPath, { withFileTypes: true })
      .filter((entry) => this.hasFile(entry.name))
      .map((entry) => ({ name: () => entry.name }));
  }

  /** Whether the working tree holds a file by this name, inside the wiki. */
  hasFile(name: string): boolean {
    const full = getConfinedPath(this.repoPath, name);
    if (full === null) {
      return false;
    }
    try {
      return fs.statSync(full).isFile() && isInsideWiki(this.repoPath, fs.realpathSync(full));
    } catch {
      return false;
    }
  }

  /** A path in the HEAD tree, or in the given one; root names only. */
  getTreeEntry(name: string, tree?: Tree): TreeEntry | null {
    if (name === "" || name.includes("/") || name.includes("\\")) {
      return null;
    }
    return (tree ?? this.getHeadTree()).getPath(name);
  }

  /**
   * A file's text as the working tree holds it now, LF-normalized with
   * invalid UTF-8 replaced. Nothing is cached: an edit or a deletion
   * after a read is seen by the next. A name outside the wiki, or a
   * symlink leading out of it, is refused; a missing file or a
   * directory reads as empty.
   */
  getText(name: string): string {
    const full = getConfinedPath(this.repoPath, name);
    if (full === null) {
      throw new WikiError(`refusing to read ${JSON.stringify(name)}: outside the wiki`);
    }
    let stat: fs.Stats;
    try {
      stat = fs.statSync(full);
    } catch {
      return "";
    }
    if (!stat.isFile()) {
      return "";
    }
    if (!isInsideWiki(this.repoPath, fs.realpathSync(full))) {
      throw new WikiError(`refusing to read ${JSON.stringify(name)}: outside the wiki`);
    }
    const content = normalizeText(fs.readFileSync(full, "utf8"));
    if (content.includes("\uFFFD") && !this.#warnedTexts.has(name)) {
      this.#warnedTexts.add(name);
      console.warn(
        `getText: ${name} contains invalid UTF-8; invalid bytes were replaced with U+FFFD`,
      );
    }
    return content;
  }

  /** The oldest and newest commits touching a path, renames followed. */
  getCommitBounds(path: string): WikiCommitBounds {
    const { bounds } = this.getIndex();

    // A page's history is its path and every name it was renamed from: the
    // bounds are the extremes over all of them.
    let earliest: WikiCommitInfo | null = null;
    let latest: WikiCommitInfo | null = null;
    for (const name of [path, ...this.getRenameHistory(path)]) {
      const found = bounds.get(name);
      if (!found) {
        continue;
      }
      if (found.earliest && (earliest === null || compareCommits(found.earliest, earliest) < 0)) {
        earliest = found.earliest;
      }
      if (found.latest && (latest === null || compareCommits(found.latest, latest) > 0)) {
        latest = found.latest;
      }
    }
    return { earliest, latest };
  }

  /** The names a path was renamed from, most recent first. */
  getRenameHistory(path: string): string[] {
    const { renames } = this.getIndex();
    const result: string[] = [];
    let current = path;
    const visited = new Set([current]);
    for (;;) {
      const predecessor = renames.get(current);
      if (predecessor === undefined || visited.has(predecessor)) {
        return result;
      }
      result.push(predecessor);
      current = predecessor;
      visited.add(current);
    }
  }

  /** Paths changed since a ref; null means everything changed. */
  getChangedPaths(fromRef: string | null): string[] | null {
    return getChangedPaths(this.#repo, this.#head, fromRef);
  }

  /** The history index, built on first use. */
  private getIndex(): WikiGitIndex {
    this.#index ??= buildHistoryIndex(this.#repo);
    return this.#index;
  }
}
