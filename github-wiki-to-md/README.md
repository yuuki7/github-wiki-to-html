# github-wiki-to-md

`@wikinder/github-wiki`: handles the Wikinder GitHub Wiki -- its repository, pages, history, metadata and Markdown dialect. Exporting it as GFM with YAML front matter is one capability; it never renders HTML.

## Directory structure

- `bin/github-wiki-to-md.ts` — CLI: reads the test wiki, data/site.json and data/md-translations, writes data/md, and records the wiki HEAD
- `docs/` — The API documentation, in Markdown (`pnpm exec nx docs github-wiki-to-md` regenerates it)
- `lib/`
  - `git/`
    - `index.ts` — The `History` class: HEAD tree, page text, commit bounds, renames, changed paths
    - `walk.ts` — The one history walk: commit bounds and the rename map from each commit's diffs
    - `support.ts` — Commit types, the es-git iterator drain, time and text normalization
  - `markdown/`
    - `index.ts` — Its public surface
    - `names.ts` — Name indexes, URL spelling, the pipe and image readings
    - `resolver.ts` — One wikilink resolved to its target and display text
    - `ranges.ts` — Verbatim and rewritten source ranges, cut at the parser's offsets
    - `html.ts` — Raw HTML blocks as one parse5 stream, wikilinks rewritten
    - `math.ts` — Writing math as dollar delimiters when it can be
    - `render.ts` — The conversion's entry
  - `meta/`
    - `index.ts` — Its public surface
    - `host.ts` — What the META.md work needs from the wiki
    - `row.ts` / `table.ts` / `legacy.ts` / `write.ts` — Rows, reading, old formats, writing
    - `rows.ts` / `redirects.ts` / `sync.ts` — Row rebuilding, redirect upkeep, the sync itself
  - `wiki/`
    - `index.ts` — The `Wiki` class: settings, opening, page readers, the Markdown export, META.md
    - `page.ts` — The `Page` class: a page read on its own (source, front matter, GFM)
    - `build.ts` / `pages.ts` / `routes.ts` / `outputs.ts` / `front-matter.ts` / `output-host.ts` / `write.ts` / `errors.ts` — The export's parts
  - `format.ts` / `schema.ts` — The public entries besides the root: the format's vocabulary, and the front matter schema
  - `index.ts` — Public API: the `Wiki` class
  - `language.ts` / `slugs.ts` — Language codes and slugs
  - `wiki/special.ts` — The special pages (Home, _Header, _Footer, _Sidebar)
- `test/`
  - `ruby/` — The Gollum compatibility check (`gollum.test.ts`) and its Ruby driver (`render.rb`)
  - `*.test.ts` — Unit tests of the module
