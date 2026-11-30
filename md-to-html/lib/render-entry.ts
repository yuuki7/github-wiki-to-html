import path from "node:path";
import type { ReactNode } from "react";
import { mdDir } from "./content.ts";
import { processMarkdown, type Heading } from "./markdown.ts";
import { renderTree } from "./render-article.ts";
import type { PageEntry } from "./types.ts";

// One entry rendered: its body as React elements and its
// headings. Rendering lives apart from the content layer
// (lib/content.ts) so that reading the entries — the route
// table's whole need — pulls in no renderer and no React.
// The images a body references live in the entry's own
// directory.

const renderedCache = new Map<
  string,
  Promise<{ body: ReactNode; headings: Heading[] }>
>();

export function renderEntry(
  entry: PageEntry,
): Promise<{ body: ReactNode; headings: Heading[] }> {
  let rendered = renderedCache.get(entry.id);
  if (!rendered) {
    rendered = processMarkdown(
      entry.body,
      path.join(mdDir, path.dirname(entry.filePath)),
    ).then(({ tree, headings }) => ({ body: renderTree(tree), headings }));
    renderedCache.set(entry.id, rendered);
  }
  return rendered;
}
