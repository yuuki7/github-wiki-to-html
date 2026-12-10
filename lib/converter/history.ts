import { type GitObject, type Repository, type Tree, type TreeEntry, openRepository } from "es-git";

// Reads the wiki's git history: the HEAD tree, the commits that
// touched each page (following renames), the rename map across the
// whole history, and the paths changed between two refs. Everything
// github-wiki-to-md derives from git lives here, so the build only
// orchestrates it.
//
// One walk over the history serves every question. The commit bounds
// of a page and the rename map are two readings of the same per-commit
// diffs, so they are collected together, once, and cached: a build
// asks about every page, and the repository does not move under it.

interface CommitInfo {
  id: string;
  author: string;
  time: Date;
}

export interface CommitBounds {
  earliest: CommitInfo | null;
  latest: CommitInfo | null;
}

interface HistoryIndex {
  bounds: Map<string, CommitBounds>;
  renames: Map<string, string>;
}

const isoSecond = (time: Date): string => time.toISOString().replace(/\.\d{3}Z$/u, "Z");

// es-git's iterators are Iterator objects without Symbol.iterator, so
// they cannot be spread or used in for...of; this drains one.
const drain = <T>(iterator: Iterator<T>): T[] => {
  const items: T[] = [];
  for (let next = iterator.next(); next.done !== true; next = iterator.next()) {
    items.push(next.value);
  }
  return items;
};

// A commit's publication time, second precision, as the front matter
// carries it.
export const commitIsoTime = isoSecond;

export class History {
  readonly #repo: Repository;
  readonly #head: string;
  #index: HistoryIndex | null = null;

  private constructor(repo: Repository, head: string) {
    this.#repo = repo;
    this.#head = head;
  }

  static async open(path: string): Promise<History> {
    const repo = await openRepository(path);
    const head = repo.head().target();
    if (!head) {
      throw new Error("HEAD does not name a commit");
    }
    return new History(repo, head);
  }

  headId(): string {
    return this.#head;
  }

  headCommit(): ReturnType<Repository["getCommit"]> {
    return this.#repo.getCommit(this.#head);
  }

  headTree(): Tree {
    return this.headCommit().tree();
  }

  // The git object an entry names, read through this history's
  // repository.
  entryObject(entry: TreeEntry): GitObject {
    return entry.toObject(this.#repo);
  }

  // Looks up a path in the HEAD tree. GitHub Wiki is flat, so a plain
  // tree lookup always suffices.
  treeEntry(path: string, tree?: Tree): TreeEntry | null {
    return (tree ?? this.headTree()).getPath(path);
  }

  // The text of a page or file in the wiki, with line endings
  // normalized to LF and invalid UTF-8 replaced, so the parser and the
  // readers of the text can treat it as plain text.
  textFor(name: string): string {
    const entry = this.treeEntry(name);
    if (!entry || entry.type() !== "Blob") {
      return "";
    }
    const blob = entry.toObject(this.#repo).peelToBlob();
    const content = normalizeText(Buffer.from(blob.content()).toString("utf8"));
    if (content.includes("\uFFFD")) {
      console.warn(
        `textFor: ${name} contains invalid UTF-8; invalid bytes were replaced with U+FFFD`,
      );
    }
    return content;
  }

  // The earliest and latest commits that touched a page, following its
  // renames. When META.md has no row for the page, these commits are
  // the source of its author and dates.
  commitBoundsFor(path: string): CommitBounds {
    const { bounds } = this.ensureIndex();
    let earliest: CommitInfo | null = null;
    let latest: CommitInfo | null = null;
    for (const name of [path, ...this.renameHistoryFor(path)]) {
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

  // The file paths this page was renamed from, most recent first.
  renameHistoryFor(path: string): string[] {
    const { renames } = this.ensureIndex();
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

  // The paths changed between two refs, or null for "everything
  // changed" (no ref, or a ref that names no commit).
  changedPaths(fromRef: string | null): string[] | null {
    if (fromRef === null) {
      return null;
    }
    if (fromRef === this.#head) {
      return [];
    }
    const previous = this.revParse(fromRef);
    if (previous === null) {
      return null;
    }
    const diff = this.#repo.diffTreeToTree(
      this.#repo.getCommit(previous).tree(),
      this.headCommit().tree(),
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

  // The commit a ref names, if any.
  revParse(ref: string): string | null {
    try {
      return this.#repo.revparseSingle(ref);
    } catch {
      return null;
    }
  }

  // A commit's parents. es-git exposes no parents accessor, so the
  // parents are asked for by revision syntax (^1, ^2, ...), each
  // syntax naming the n-th parent; the first failure ends the list.
  parentsOf(commitId: string): string[] {
    const parents: string[] = [];
    for (let n = 1; ; n += 1) {
      try {
        parents.push(this.#repo.revparseSingle(`${commitId}^${n}`));
      } catch {
        return parents;
      }
    }
  }

  // Every path in a tree, in preorder. The wiki is flat, but the walk
  // is general, so a root commit's bounds do not depend on that.
  private treePaths(tree: Tree): string[] {
    const paths: string[] = [];
    const walk = (treeId: string, prefix: string): void => {
      for (const entry of drain(this.#repo.getTree(treeId).iter())) {
        if (entry.type() === "Tree") {
          walk(entry.id(), `${prefix}${entry.name()}/`);
        } else {
          paths.push(`${prefix}${entry.name()}`);
        }
      }
    };
    walk(tree.id(), "");
    return paths;
  }

  private ensureIndex(): HistoryIndex {
    if (this.#index) {
      return this.#index;
    }
    const bounds = new Map<string, CommitBounds>();
    const renames = new Map<string, string>();
    const record = (path: string, info: CommitInfo): void => {
      const current = bounds.get(path) ?? { earliest: null, latest: null };
      if (current.earliest === null || info.time < current.earliest.time) {
        current.earliest = info;
      }
      if (current.latest === null || info.time > current.latest.time) {
        current.latest = info;
      }
      bounds.set(path, current);
    };

    const walk = this.#repo.revwalk();
    walk.pushHead();
    let id: string | null;
    while ((id = walk.next()) !== null) {
      const commit = this.#repo.getCommit(id);
      const info: CommitInfo = {
        id,
        author: commit.author().name,
        time: commit.time(),
      };
      const parents = this.parentsOf(id);
      if (parents.length === 0) {
        // A root commit creates every path in its tree.
        for (const path of this.treePaths(commit.tree())) {
          record(path, info);
        }
        continue;
      }
      for (const parentId of parents) {
        const diff = this.#repo.diffTreeToTree(
          this.#repo.getCommit(parentId).tree(),
          commit.tree(),
        );
        // Snapshot the plain deltas before similarity detection
        // consumes the added/deleted pairs it links.
        const plain = drain(diff.deltas()).map(
          (delta) => [delta.status(), delta.newFile().path()] as const,
        );
        diff.findSimilar({ renames: true });
        const marked = new Set<string>();
        for (const delta of drain(diff.deltas())) {
          const older = delta.oldFile().path();
          const newer = delta.newFile().path();
          if (delta.status() === "Renamed" && older && newer) {
            // First seen wins, and the walk starts at HEAD, so the
            // most recent rename is recorded first.
            if (!renames.has(newer)) {
              renames.set(newer, older);
            }
            marked.add(newer);
            marked.add(older);
          }
          for (const path of [older, newer]) {
            if (path) {
              record(path, info);
            }
          }
        }
        warnUnlinkedRename(plain, marked);
      }
    }
    this.#index = { bounds, renames };
    return this.#index;
  }
}

const normalizeText = (text: string): string => text.replaceAll(/\r\n?/gu, "\n");

// Warns when a commit deletes one .md file and adds another and the
// rename detector found no link between them: the telltale shape of
// "rename and fully rewrite". Diagnostics only; no effect on the rows.
const warnUnlinkedRename = (
  plain: readonly (readonly [string, string | null])[],
  marked: ReadonlySet<string>,
): void => {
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
};
