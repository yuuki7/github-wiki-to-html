import path from "node:path";
import type { ComponentType, ReactNode } from "react";
import { mdDir } from "./content.ts";
import { type Heading, processMarkdown } from "./markdown.ts";
import { type AnchorProps, renderTree } from "./render-article.ts";
import type { PageEntry } from "./content.ts";

// One entry rendered: its body as React elements and its
// headings. Rendering lives apart from the content layer
// (src/pipeline/content.ts) so that reading the entries — the route
// table's whole need — pulls in no renderer and no React.
// The images a body references live in the entry's own
// directory.

// Keyed by the entry object itself: the same entry is asked for by
// the head, the shell and the page, and entries are stable objects
// for the process's life. An id key would trust that no two entries
// ever share one; the object key cannot be wrong.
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
