# github-wiki-to-md

`@wikinder/github-wiki`: a GitHub Wiki repository in, a Markdown tree with YAML front matter out. No HTML.

## Directory structure

- `bin/github-wiki-to-md.ts` — CLI: reads data/wiki, data/site.json and data/translations, writes data/md, and records the wiki HEAD
- `lib/`
  - `history.ts` — Git history through es-git: the HEAD tree, page text, commit bounds, renames, changed paths
  - `index.ts` — Public API: `Wiki` and `readSite`
  - `language.ts` — Language codes: normalization (Chinese to `zh`/`zh-hant`), script detection, the placeholder language detector
  - `meta.ts` — META.md: the row table, its parsing and writing, and the sync that absorbs renames and prunes colliding aliases
  - `schema.ts` — The interchange format: the zod schema of the front matter, and `parsePageData`
  - `site.ts` — Reads data/site.json for the CLI: the language and the supported languages
  - `slugs.ts` — Titles and slugs: `slugForTitle`, `titleForSlug`, the safe-slug check
  - `tags.ts` — Gollum's Markdown dialect to GFM: wikilinks, images, raw HTML blocks, and the verbatim ranges (code, math)
  - `wiki.ts` — The `Wiki` class: opens the repository and builds the output tree (pages, translations, special pages, redirects, image assets), with the output safety and cleanup
- `test/`
  - `ruby/` — The Gollum compatibility check (`gollum.test.ts`) and its Ruby driver (`render.rb`)
  - `*.test.ts` — Unit tests of the module
