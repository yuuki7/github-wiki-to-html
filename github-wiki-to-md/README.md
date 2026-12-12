# github-wiki-to-md

`@wikinder/github-wiki`: a GitHub Wiki repository in, a Markdown tree with YAML front matter out. No HTML.

## Directory structure

- `bin/github-wiki-to-md.ts` — CLI: reads the test wiki, data/site.json and data/md-translations, writes data/md, and records the wiki HEAD
- `docs/` — The API documentation, in Markdown (`pnpm exec nx docs github-wiki-to-md` regenerates it)
- `lib/`
  - `wiki/`
    - `errors.ts` — The build's own error class
    - `outputs.ts` — Front matter and page rendering: articles, specials, translations, redirects
    - `pages.ts` — Reading the repository's pages: root entries, page list, link index, originals, language
    - `routes.ts` — The language matrix and per-language link routes, with their checks
    - `translations.ts` — Reading the translations directory
    - `links.ts` — Re-routing a translation's internal links to its language
    - `wiki.ts` — The `Wiki` class: options, opening, and the build's orchestration
    - `write.ts` — Confined writing and stale-output cleanup
  - `history.ts` — Git history through es-git: the HEAD tree, page text, commit bounds, renames, changed paths
  - `index.ts` — Public API: `Wiki` and `readSite`
  - `language.ts` — Language codes: normalization (Chinese to `zh`/`zh-hant`), script detection, the placeholder language detector
  - `meta.ts` — META.md: the row table, its parsing and writing, and the sync that absorbs renames and prunes colliding aliases
  - `schema.ts` — The interchange format: the zod schema of the front matter, and `parsePageData`
  - `site.ts` — Reads data/site.json for the CLI: the language and the supported languages
  - `slugs.ts` — Titles and slugs: `slugForTitle`, `titleForSlug`, the safe-slug check
  - `tags.ts` — Gollum's Markdown dialect to GFM: wikilinks, images, raw HTML blocks, and the verbatim ranges (code, math)
- `test/`
  - `ruby/` — The Gollum compatibility check (`gollum.test.ts`) and its Ruby driver (`render.rb`)
  - `*.test.ts` — Unit tests of the module
