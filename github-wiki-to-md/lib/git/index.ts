/**
 * The wiki's git history. One revwalk builds the index behind commit bounds and the rename map --
 * both are readings of its diffs; HEAD tree, page text and changed paths are answered directly.
 * @packageDocumentation
 */

import fs from "node:fs";
import path from "node:path";
import { type GitObject, type Repository, type Tree, type TreeEntry, openRepository } from "es-git";
import { buildHistoryIndex, findCommit } from "./walk.ts";
import {
  type WikiCommitBounds,
  type WikiCommitInfo,
  type WikiHistoryIndex,
  drain,
  normalizeText,
} from "./support.ts";

export { commitIsoTime } from "./support.ts";
export type { WikiCommitBounds } from "./support.ts";

/** The wiki's git history through es-git: one walk feeds commit bounds, renames and changed paths. */
export class WikiHistory {
  readonly #repo: Repository;
  readonly #head: string;

  /** The repository's working directory. */
  readonly repoPath: string;
  #index: WikiHistoryIndex | null = null;

  // WikiPage text by name: read once, so a page read for its language is not read again.
  #texts = new Map<string, string>();

  private constructor(repo: Repository, head: string, repoPath: string) {
    this.#repo = repo;
    this.#head = head;
    this.repoPath = repoPath;
  }

  static async open(path: string): Promise<WikiHistory> {
    const repo = await openRepository(path);
    const head = repo.head().target();
    if (!head) {
      throw new Error("HEAD does not name a commit");
    }
    return new WikiHistory(repo, head, path);
  }

  /** The HEAD commit id. */
  getHeadId(): string {
    return this.#head;
  }

  /** The HEAD commit. */
  getHeadCommit(): ReturnType<Repository["getCommit"]> {
    return this.#repo.getCommit(this.#head);
  }

  /** The HEAD tree. */
  getHeadTree(): Tree {
    return this.getHeadCommit().tree();
  }

  /** The git object a tree entry names. */
  getEntryObject(entry: TreeEntry): GitObject {
    return entry.toObject(this.#repo);
  }

  /** Every entry in the HEAD tree's root (the wiki is flat: no subtrees). */
  getRootEntries(): { name(): string }[] {
    return fs
      .readdirSync(this.repoPath, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => ({ name: () => entry.name }));
  }

  /** Whether the working tree holds a file. */
  hasFile(name: string): boolean {
    return fs.existsSync(path.join(this.repoPath, name));
  }

  /** A path in the HEAD tree, or in the given one. */
  getTreeEntry(path: string, tree?: Tree): TreeEntry | null {
    return (tree ?? this.getHeadTree()).getPath(path);
  }

  /** A file's text, LF-normalized with invalid UTF-8 replaced; read once and kept. */
  getText(name: string): string {
    const cached = this.#texts.get(name);
    if (cached !== undefined) {
      return cached;
    }
    const full = path.join(this.repoPath, name);
    if (!fs.existsSync(full)) {
      return "";
    }
    const content = normalizeText(fs.readFileSync(full, "utf8"));
    if (content.includes("\uFFFD")) {
      console.warn(
        `getText: ${name} contains invalid UTF-8; invalid bytes were replaced with U+FFFD`,
      );
    }
    this.#texts.set(name, content);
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
      if (found.earliest && (earliest === null || found.earliest.time < earliest.time)) {
        earliest = found.earliest;
      }
      if (found.latest && (latest === null || found.latest.time > latest.time)) {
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
    if (fromRef === null) {
      return null;
    }
    if (fromRef === this.#head) {
      return [];
    }
    const previous = findCommit(this.#repo, fromRef);
    if (previous === null) {
      return null;
    }
    const diff = this.#repo.diffTreeToTree(
      this.#repo.getCommit(previous).tree(),
      this.getHeadCommit().tree(),
    );
    const paths = new Set<string>();
    for (const delta of drain(diff.deltas())) {
      for (const file of [delta.oldFile(), delta.newFile()]) {
        const path = file.path();
        if (path) {
          paths.add(path);
        }
      }
    }
    return [...paths];
  }

  /** The commit id a ref names, or null. */
  private getIndex(): WikiHistoryIndex {
    this.#index ??= buildHistoryIndex(this.#repo);
    return this.#index;
  }
}
