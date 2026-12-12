# @wikinder/github-wiki

## Modules

| Module | Description |
| ------ | ------ |
| [history](history/index.md) | The wiki's git history. One revwalk builds the index behind commit bounds and the rename map -- both are readings of its diffs; HEAD tree, page text and changed paths are answered directly. |
| [history/support](history/support/index.md) | The history's shared pieces: the commit types, the es-git iterator drain, and the time and text normalizations. |
| [history/walk](history/walk/index.md) | The one history walk: commit bounds and the rename map, read from each commit's diffs against its parents. |
| [index](index/index.md) | The public surface of the module: the GFM export and the site metadata it reads. The front matter schema is the second entry point, so a consumer that only validates the interchange format does not load the git and filesystem side. |
| [language](language/index.md) | Language codes: detecting a page body's language and normalizing a code to the site's directory form. Chinese is "zh" (Simplified, the default) or "zh-hant" (Traditional): region codes decide directly, otherwise script-only characters are counted. Detection is a writing-system heuristic behind one type, replaceable later. |
| [meta](meta/index.md) | The META.md model's public surface: rows, the table, and the sync. |
| [meta/host](meta/host/index.md) | What the META.md work needs from the wiki, and nothing more. |
| [meta/legacy](meta/legacy/index.md) | META.md files written by older versions: the Aliases column, read into the current row shape. |
| [meta/redirects](meta/redirects/index.md) | The redirect rows' upkeep: renames absorbed as redirects, chains flattened, and rows that would shadow a page pruned. |
| [meta/row](meta/row/index.md) | The META.md row: its shape, and the table cells it is read from and written as. |
| [meta/rows](meta/rows/index.md) | Rebuilding one article row: inherited fields, refreshed dates, and the fresh row a page with no META history gets. |
| [meta/sync](meta/sync/index.md) | The META.md sync: article rows rebuilt from git history, kept fields and all, in a full or an incremental pass. |
| [meta/table](meta/table/index.md) | The META.md table as read: rows, their redirects, and the legacy forms they may come in. |
| [meta/write](meta/write/index.md) | META.md written back: the table in its sorted order, atomically. |
| [schema](schema/index.md) | The front matter of one content file, as the GFM export writes it, by page kind. The one source of truth for the shapes: the site's types are inferred from it, so a field cannot exist here and be forgotten there. |
| [site](site/index.md) | data/site.json as the wiki-to-GFM CLI reads it: only the language keys, checked so a wrong value fails the build instead of producing a wrong site. The site validates the whole file on its own. |
| [slugs](slugs/index.md) | Page titles and slugs, the way gollum's page files do it: trimmed, spaces become hyphens, everything else passes through. The transform is lossy by design -- a literal hyphen is indistinguishable from a mapped space -- so titleForSlug turns every hyphen back into a space and no round trip is assumed. |
| [tags](tags/index.md) | The dialect conversion's public surface. |
| [tags/html](tags/html/index.md) | Raw HTML blocks as one parse5 stream, with wikilinks in their text nodes rewritten. |
| [tags/names](tags/names/index.md) | The dialect's vocabulary: name indexes, URL spelling, and the pipe and image readings wikilinks share. |
| [tags/ranges](tags/ranges/index.md) | A page's source ranges, cut at the parser's offsets: verbatim code, math and inline HTML, and rewritten raw HTML blocks. |
| [tags/render](tags/render/index.md) | The conversion's entry: a page's Markdown in, GFM out. |
| [tags/resolver](tags/resolver/index.md) | One wikilink, resolved: its target canonicalized to the wiki's spelling and routed to the rendered language. |
| [wiki](wiki/index.md) | The Wiki class: the build's settings, opening a repository, and the orchestration that turns it into a Markdown tree. |
| [wiki/build](wiki/build/index.md) | The build's orchestration: pages, translations, routes, and every output kind, from one resolved view of the wiki. |
| [wiki/errors](wiki/errors/index.md) | The error a build fails with on purpose: bad input, an unsupported translation, an unsafe output path. Callers can tell it apart from a bug or a library error by its class. |
| [wiki/front-matter](wiki/front-matter/index.md) | A page's front matter and its rendered body: the block the site reads, and the author and dates it carries. |
| [wiki/links](wiki/links/index.md) | Re-routing a translated page's links: its body is GFM translated from the original's, so its internal links still name the original's language. Each is rewritten to the version the translation's language serves, and nothing else in the document is touched. |
| [wiki/output-host](wiki/output-host/index.md) | What rendering a page needs from the wiki, and nothing more. |
| [wiki/outputs](wiki/outputs/index.md) | The page outputs: an article's front matter, the special pages, the translations, and the redirect rows. |
| [wiki/pages](wiki/pages/index.md) | Reading the wiki's pages: root entries, the generated page list, the link index, the originals and their languages. |
| [wiki/routes](wiki/routes/index.md) | The language matrix of the build and the link routes it gives each language, with the checks that refuse an incomplete or ambiguous one. |
| [wiki/translations](wiki/translations/index.md) | The translations directory: one record per file, refused when it cannot belong (unknown language, no original, the original's own language). A translation is GFM, translated from the converted page, never wiki dialect. |
| [wiki/write](wiki/write/index.md) | Writing the tree: confined paths only, stale generated files removed, META.md written back last. |
