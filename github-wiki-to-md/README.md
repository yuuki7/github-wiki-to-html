# github-wiki-to-md

The `@wikinder/github-wiki` module and its CLI: a GitHub Wiki repository in, a Markdown tree with YAML front matter out. No HTML.

## `lib/`

- `index.ts` — The module's public API: `Wiki` and `readSite`.
- `wiki.ts` — The `Wiki` class: opens the repository and builds the output tree (pages, translations, special pages, redirects, image assets), with the output safety and cleanup.
- `history.ts` — Git history through es-git: the HEAD tree, page text, commit bounds, renames, and changed paths.
- `meta.ts` — META.md: the row table, its parsing and writing, and the sync that absorbs renames and prunes colliding aliases.
- `tags.ts` — Gollum's Markdown dialect to GFM: wikilinks, images, raw HTML blocks, and the verbatim ranges (code, math).
- `language.ts` — Language codes: normalization (Chinese to `zh`/`zh-hant`), script detection, and the placeholder language detector.
- `slugs.ts` — Titles and slugs: `slugForTitle`, `titleForSlug`, and the safe-slug check.
- `schema.ts` — The interchange format: the zod schema of the front matter, and `parsePageData`.
- `site.ts` — Reads data/site.json for the CLI: the language and the supported languages.

## `bin/`

- `github-wiki-to-md.ts` — The CLI: reads data/wiki, data/site.json and data/translations, writes data/md, and records the wiki HEAD.

## `test/`

- `lib/` — The module's unit tests.
- `ruby/` — The Gollum compatibility check (`gollum.test.ts`) and its Ruby driver (`render.rb`).
