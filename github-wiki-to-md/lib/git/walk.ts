/**
 * The one history walk: commit bounds and the rename map, read from each
 * commit's diffs against its parents.
 * @packageDocumentation
 */

import type { Repository, Tree } from "es-git";
import { type WikiCommitBounds, drain, warnUnlinkedRename } from "./support.ts";
import type { WikiCommitInfo, WikiHistoryIndex } from "./support.ts";

/** The commit id a ref names, or null. */
export const findCommit = (repo: Repository, ref: string): string | null => {
  try {
    return repo.revparseSingle(ref);
  } catch {
    return null;
  }
};

/**
 * A commit's parents, asked by revision syntax (es-git exposes none).
 */
const parentsOf = (repo: Repository, commitId: string): string[] => {
  const parents: string[] = [];
  for (let n = 1; ; n += 1) {
    try {
      parents.push(repo.revparseSingle(`${commitId}^${n}`));
    } catch {
      return parents;
    }
  }
};

/**
 * Every file path in a tree, recursing into subtrees.
 */
const treePaths = (repo: Repository, tree: { id(): string }): string[] => {
  const paths: string[] = [];
  const walk = (treeId: string, prefix: string): void => {
    for (const entry of drain(repo.getTree(treeId).iter())) {
      if (entry.type() === "Tree") {
        walk(entry.id(), `${prefix}${entry.name()}/`);
      } else {
        paths.push(`${prefix}${entry.name()}`);
      }
    }
  };
  walk(tree.id(), "");
  return paths;
};

/**
 * One commit's diff against one parent: bounds for every touched path,
 * renames absorbed (first seen wins, the walk's order being unspecified),
 * and a warning for a rename the detector could not link.
 */
const recordParentDiff = (
  context: {
    repo: Repository;
    info: WikiCommitInfo;
    commitTree: Tree;
    record: (path: string, info: WikiCommitInfo) => void;
    renames: Map<string, string>;
  },
  parentId: string,
): void => {
  const { repo, info, commitTree, record, renames } = context;
  const diff = repo.diffTreeToTree(repo.getCommit(parentId).tree(), commitTree);

  // Snapshot the plain deltas before similarity detection consumes the
  // added/deleted pairs it links.
  const plain = drain(diff.deltas()).map(
    (delta) => [delta.status(), delta.newFile().path()] as const,
  );
  diff.findSimilar({ renames: true });
  const marked = new Set<string>();
  for (const delta of drain(diff.deltas())) {
    const older = delta.oldFile().path();
    const newer = delta.newFile().path();
    if (delta.status() === "Renamed" && older && newer) {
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
};

/** The one walk: commit bounds and the rename map, from each commit's diffs. */
export const buildHistoryIndex = (repo: Repository): WikiHistoryIndex => {
  const bounds = new Map<string, WikiCommitBounds>();
  const renames = new Map<string, string>();
  const record = (path: string, info: WikiCommitInfo): void => {
    const current = bounds.get(path) ?? { earliest: null, latest: null };
    if (current.earliest === null || info.time < current.earliest.time) {
      current.earliest = info;
    }
    if (current.latest === null || info.time > current.latest.time) {
      current.latest = info;
    }
    bounds.set(path, current);
  };

  const walk = repo.revwalk();
  walk.pushHead();
  let id: string | null;
  while ((id = walk.next()) !== null) {
    const commit = repo.getCommit(id);
    const info: WikiCommitInfo = {
      id,
      author: commit.author().name,
      time: commit.time(),
    };
    const parents = parentsOf(repo, id);
    if (parents.length === 0) {
      for (const path of treePaths(repo, commit.tree())) {
        record(path, info);
      }
      continue;
    }
    for (const parentId of parents) {
      recordParentDiff({ repo, info, commitTree: commit.tree(), record, renames }, parentId);
    }
  }
  return { bounds, renames };
};
