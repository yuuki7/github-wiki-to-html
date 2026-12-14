# github-wiki-to-md

`@wikinder/github-wiki`: handles the Wikinder GitHub Wiki -- its repository, pages, history, metadata and Markdown dialect. Exporting it as GFM with YAML front matter is one capability; it never renders HTML.

## Directory structure

- `bin/github-wiki-to-md.ts` — CLI: reads the test wiki, data/site.json and data/md-translations, writes data/md, and records the wiki HEAD
- `docs/` — The API documentation, in Markdown (`pnpm exec nx docs github-wiki-to-md` regenerates it)
- `lib/`
  - `index.ts` — The `Wiki` class (the public API): settings, opening, page readers, the Markdown export, META.md
  - `page.ts` / `page-reading.ts` — The `Page` class, and the pages it reads
  - `build.ts` / `routes.ts` / `outputs.ts` / `front-matter.ts` / `output-host.ts` / `redirects.ts` / `write.ts` / `errors.ts` / `options.ts` / `special.ts` — The export's parts
  - `format.ts` / `schema.ts` — The public entries besides the root: the format's vocabulary, and the front matter schema
  - `language.ts` / `slugs.ts` — Language codes and slugs
  - `git/` — The git access: `index.ts` (the `WikiGit` class), `walk.ts` (the one history walk), `support.ts`
  - `markdown/` — The dialect conversion: `names.ts`, `resolver.ts`, `ranges.ts`, `html.ts`, `math.ts`, `render.ts`
  - `meta/` — The META.md model: `index.ts` (the `WikiMeta` class), `host.ts`, `row.ts`, `table.ts`, `legacy.ts`, `write.ts`, `rows.ts`, `redirects.ts`, `sync.ts`
- `test/`
  - `ruby/` — The Gollum compatibility check (`gollum.test.ts`) and its Ruby driver (`render.rb`)
  - `*.test.ts` — Unit tests of the module
