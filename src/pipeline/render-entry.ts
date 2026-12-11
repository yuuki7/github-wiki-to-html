import path from "node:path";
import type { ComponentType, ReactNode } from "react";
import { mdDir } from "./content.ts";
import { type Heading, processMarkdown } from "./markdown.ts";
import { type AnchorProps, renderTree } from "./render-article.ts";
import type { PageEntry } from "./content.ts";

// One entry rendered to React body, headings and hasMath; images resolve
// beside the entry's file under data/md/.

// Cached by entry object for the process; the first Anchor wins, and
// failures stay cached.
const renderedCache = new WeakMap<
  PageEntry,
  Promise<{ body: ReactNode; headings: Heading[]; hasMath: boolean }>
>();

export const renderEntry = (
  entry: PageEntry,
  Anchor: ComponentType<AnchorProps>,
): Promise<{ body: ReactNode; headings: Heading[]; hasMath: boolean }> => {
  let rendered = renderedCache.get(entry);
  if (!rendered) {
    rendered = processMarkdown(entry.body, path.join(mdDir, path.dirname(entry.filePath))).then(
      ({ tree, headings, hasMath }) => ({
        body: renderTree(tree, Anchor),
        headings,
        hasMath,
      }),
    );
    renderedCache.set(entry, rendered);
  }
  return rendered;
};
