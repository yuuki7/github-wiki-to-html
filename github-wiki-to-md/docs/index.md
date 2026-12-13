# @wikinder/github-wiki

## Modules

| Module | Description |
| ------ | ------ |
| [format](format/index.md) | The interchange format's vocabulary: language codes and page slugs, as the writer and every reader must spell them. Separate from the package root so a reader does not load the git and filesystem side. |
| [git](git/index.md) | The wiki's git history. One revwalk builds the index behind commit bounds and the rename map -- both are readings of its diffs; HEAD tree, page text and changed paths are answered directly. |
| [git/support](git/support/index.md) | The history's shared pieces: the commit types, the es-git iterator drain, and the time and text normalizations. |
| [git/walk](git/walk/index.md) | The one history walk: commit bounds and the rename map, read from each commit's diffs against its parents. |
| [index](index/index.md) | The public surface of the module: the Wiki class. The front matter schema and the format's vocabulary are separate entries, so a consumer that only reads the interchange format does not load the git and filesystem side. |
| [language](language/index.md) | Language codes: detecting a page body's language and normalizing a code to the site's directory form. Chinese is "zh" (Simplified, the default) or "zh-hant" (Traditional): region codes decide directly, otherwise script-only characters are counted. Detection is a writing-system heuristic behind one type, replaceable later. |
| [markdown](markdown/index.md) | The dialect conversion's public surface. |
| [markdown/html](markdown/html/index.md) | Raw HTML blocks as one parse5 stream, with wikilinks in their text nodes rewritten. |
| [markdown/math](markdown/math/index.md) | Writing math in the forms GitHub reads, and only when it can be written so: the delimiters must pair, so the content is trimmed and must hold no dollar. |
| [markdown/names](markdown/names/index.md) | The dialect's vocabulary: name indexes, URL spelling, and the pipe and image readings wikilinks share. |
| [markdown/ranges](markdown/ranges/index.md) | A page's source ranges, cut at the parser's offsets: verbatim code, math and inline HTML, and rewritten raw HTML blocks. |
| [markdown/render](markdown/render/index.md) | The conversion's entry: a page's Markdown in, GFM out. |
| [markdown/resolver](markdown/resolver/index.md) | One wikilink, resolved: its target canonicalized to the wiki's spelling and routed to the rendered language. |
| [meta](meta/index.md) | The META.md model's public surface: rows, the table, and the sync. |
| [meta/access](meta/access/index.md) | The wiki's META.md, held for it: read, synced from the history, written back. One holder of the rows, so the Wiki class only delegates. |
| [meta/host](meta/host/index.md) | What the META.md work needs from the wiki, and nothing more. |
| [meta/legacy](meta/legacy/index.md) | META.md files written by older versions: the Aliases column, read into the current row shape. |
| [meta/redirects](meta/redirects/index.md) | The redirect rows' upkeep: renames absorbed as redirects, chains flattened, and rows that would shadow a page pruned. |
| [meta/row](meta/row/index.md) | The META.md row: its shape, and the table cells it is read from and written as. |
| [meta/rows](meta/rows/index.md) | Rebuilding one article row: inherited fields, refreshed dates, and the fresh row a page with no META history gets. |
| [meta/sync](meta/sync/index.md) | The META.md sync: article rows rebuilt from git history, kept fields and all, in a full or an incremental pass. |
| [meta/table](meta/table/index.md) | The META.md table as read: rows, their redirects, and the legacy forms they may come in. |
| [meta/write](meta/write/index.md) | META.md written back: the table in its sorted order, atomically. |
| [schema](schema/index.md) | The front matter of one content file, as the GFM export writes it, by page type. The one source of truth for the shapes: the site's types are inferred from it, so a field cannot exist here and be forgotten there. |
| [slugs](slugs/index.md) | Page titles and slugs, the way gollum's page files do it: trimmed, spaces become hyphens, everything else passes through. The transform is lossy by design -- a literal hyphen is indistinguishable from a mapped space -- so titleForSlug turns every hyphen back into a space and no round trip is assumed. |
| [wiki](wiki/index.md) | The Wiki class: the Wikinder GitHub Wiki, opened from its repository, pages read one at a time, the export composed on top. |
| [wiki/build](wiki/build/index.md) | The build's orchestration: pages, translations, routes, and every output kind, from one resolved view of the wiki. |
| [wiki/errors](wiki/errors/index.md) | The error a build fails with on purpose: bad input, an unsupported translation, an unsafe output path. Callers can tell it apart from a bug or a library error by its class. |
| [wiki/front-matter](wiki/front-matter/index.md) | A page's front matter and rendered body: the YAML block the site reads, the author and dates it carries, and the GFM the Markdown dialect becomes. |
| [wiki/output-host](wiki/output-host/index.md) | What rendering a page needs from the wiki, and nothing more. |
| [wiki/outputs](wiki/outputs/index.md) | The redirect outputs: one redirect page per META.md redirect row. |
| [wiki/page](wiki/page/index.md) | One page of the wiki as a reader sees it: its identity, its raw source, and its Markdown with front matter. A page is read on its own -- no whole-wiki pass stands behind it -- so the reading costs what the page costs. |
| [wiki/pages](wiki/pages/index.md) | Reading the wiki's pages: root entries, the generated page list, the link index, the originals and their languages. |
| [wiki/redirects](wiki/redirects/index.md) | The redirect rows of the export: META.md's, or the rename history's when no META.md is used. |
| [wiki/routes](wiki/routes/index.md) | The language matrix of the build and the link routes it gives each language, with the checks that refuse an incomplete or ambiguous one. |
| [wiki/settings](wiki/settings/index.md) | The Wiki options, validated once: language codes in their site form. |
| [wiki/special](wiki/special/index.md) | The GitHub Wiki special pages: the home page and the sub-pages GitHub renders around a page's content (`_Header`, `_Footer`, `_Sidebar`). |
| [wiki/write](wiki/write/index.md) | Writing the tree: confined paths only, stale generated files removed, META.md written back last. |
