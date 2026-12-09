import path from "node:path";
import type { ComponentType, ReactNode } from "react";
import { mdDir } from "./content.ts";
import { type Heading, processMarkdown } from "./markdown.ts";
import { type AnchorProps, renderTree } from "./render-article.ts";
import type { PageEntry } from "../types.ts";

// One entry rendered: its body as React elements and its
// headings. Rendering lives apart from the content layer
// (lib/content.ts) so that reading the entries — the route
// table's whole need — pulls in no renderer and no React.
// The images a body references live in the entry's own
// directory.

const renderedCache = new Map<
  string,
  Promise<{ body: ReactNode; headings: Heading[]; hasMath: boolean }>
>();

export const renderEntry = (
  entry: PageEntry,
  Anchor: ComponentType<AnchorProps>,
): Promise<{ body: ReactNode; headings: Heading[]; hasMath: boolean }> => {
  let rendered = renderedCache.get(entry.id);
  if (!rendered) {
    rendered = processMarkdown(entry.body, path.join(mdDir, path.dirname(entry.filePath))).then(
      ({ tree, headings, hasMath }) => ({
        body: renderTree(tree, Anchor),
        headings,
        hasMath,
      }),
    );
    renderedCache.set(entry.id, rendered);
  }
  return rendered;
};
