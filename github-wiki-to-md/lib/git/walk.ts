/**
 * The one history walk: commit bounds and the rename map, read from each
 * commit's diffs against its parents.
 * @packageDocumentation
 */

import type { Repository, Tree } from "es-git";
import { WikiError } from "../errors.ts";
import { type WikiCommitBounds, compareCommits, drain, warnUnlinkedRename } from "./support.ts";
import type { WikiCommitInfo, WikiGitIndex } from "./support.ts";

/** The commit id a ref names, or null. */
function findCommit(repo: Repository, ref: string): string | null {
  try {
    return repo.revparseSingle(ref);
  } catch {
    return null;
  }
}

/**
 * A commit's parents, asked by revision syntax (es-git exposes none).
 */
function getParents(repo: Repository, commitId: string): string[] {
  const parents: string[] = [];
  for (let n = 1; ; n += 1) {
    try {
      parents.push(repo.revparseSingle(`${commitId}^${n}`));
    } catch {
      return parents;
    }
  }
}

/**
 * Every file path in a tree, recursing into subtrees.
 */
function getTreePaths(repo: Repository, tree: { id(): string }): string[] {
  const paths: string[] = [];
  function walk(treeId: string, prefix: string): void {
    for (const entry of drain(repo.getTree(treeId).iter())) {
      if (entry.type() === "Tree") {
        walk(entry.id(), `${prefix}${entry.name()}/`);
      } else {
        paths.push(`${prefix}${entry.name()}`);
      }
    }
  }
  walk(tree.id(), "");
  return paths;
}

/**
 * One commit's diff against one parent: bounds for every touched path,
 * renames absorbed, and a warning for a rename the detector could not
 * link. A name renamed from two different predecessors is refused: one
 * predecessor is all the map can state, and choosing silently would
 * invent a history.
 */
function recordParentDiff(
  context: {
    repo: Repository;
    info: WikiCommitInfo;
    commitTree: Tree;
    record: (path: string, info: WikiCommitInfo) => void;
    renames: Map<string, string>;
  },
  parentId: string,
): void {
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
      const claimed = renames.get(newer);
      if (claimed !== undefined && claimed !== older) {
        throw new WikiError(
          `page ${newer} was renamed from both ${claimed} and ${older}; ` +
            `which predecessor it has cannot be stated, so the alias must be set in META.md manually`,
        );
      }
      renames.set(newer, older);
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

/** The one walk: commit bounds and the rename map, from each commit's diffs. */
export function buildHistoryIndex(repo: Repository): WikiGitIndex {
  const bounds = new Map<string, WikiCommitBounds>();
  const renames = new Map<string, string>();
  function record(path: string, info: WikiCommitInfo): void {
    const current = bounds.get(path) ?? { earliest: null, latest: null };
    if (current.earliest === null || compareCommits(info, current.earliest) < 0) {
      current.earliest = info;
    }
    if (current.latest === null || compareCommits(info, current.latest) > 0) {
      current.latest = info;
    }
    bounds.set(path, current);
  }

  const { infos, parentsById } = getCommitInfos(repo);
  for (const info of infos) {
    const commit = repo.getCommit(info.id);
    const parents = parentsById.get(info.id) ?? [];
    if (parents.length === 0) {
      for (const path of getTreePaths(repo, commit.tree())) {
        record(path, info);
      }
      continue;
    }
    for (const parentId of parents) {
      recordParentDiff({ repo, info, commitTree: commit.tree(), record, renames }, parentId);
    }
  }
  return { bounds, renames };
}

/**
 * Every commit reachable from HEAD, newest first by commit order (time,
 * depth, id -- total, so the walk's unspecified order cannot leak), with
 * each commit's parents.
 */
function getCommitInfos(repo: Repository): {
  infos: WikiCommitInfo[];
  parentsById: Map<string, string[]>;
} {
  const walk = repo.revwalk();
  walk.pushHead();
  const ids: string[] = [];
  let walked: string | null;
  while ((walked = walk.next()) !== null) {
    ids.push(walked);
  }
  const parentsById = new Map(ids.map((id) => [id, getParents(repo, id)]));
  const depthById = new Map<string, number>();
  function getDepth(id: string): number {
    const known = depthById.get(id);
    if (known !== undefined) {
      return known;
    }
    const parents = parentsById.get(id) ?? [];
    const depth = parents.length === 0 ? 0 : 1 + Math.max(...parents.map(getDepth));
    depthById.set(id, depth);
    return depth;
  }
  const infos = ids.map((id): WikiCommitInfo => {
    const commit = repo.getCommit(id);
    return { id, author: commit.author().name, time: commit.time(), depth: getDepth(id) };
  });
  infos.sort((a, b) => compareCommits(b, a));
  return { infos, parentsById };
}

/** Paths changed since a ref; null means everything changed. */
export function getChangedPaths(
  repo: Repository,
  head: string,
  fromRef: string | null,
): string[] | null {
  if (fromRef === null) {
    return null;
  }
  if (fromRef === head) {
    return [];
  }
  const previous = findCommit(repo, fromRef);
  if (previous === null) {
    return null;
  }
  const diff = repo.diffTreeToTree(repo.getCommit(previous).tree(), repo.getCommit(head).tree());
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
