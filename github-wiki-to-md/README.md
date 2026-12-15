# github-wiki-to-md

`@wikinder/github-wiki`: handles the Wikinder GitHub Wiki -- its repository, pages, history, metadata and Markdown dialect. Exporting it as GFM with YAML front matter is one capability; it never renders HTML.

The defaults are opt-in: no metadata file, no site language and no language detector is a complete export, with languageless articles at the root and no `language` in their front matter. Labels live in the metadata table: editors attach any alphanumeric/underscore word, and only `unlisted` and `unpublished` mean anything to the site, so without a metadata file neither can take effect. A page's author is its creator -- the oldest commit's author -- with or without the table.

## Directory structure

- `bin/github-wiki-to-md.ts` — CLI: reads the test wiki and data/site.json, writes data/md, and records the wiki HEAD (it never reads the translations)
- `docs/` — The API documentation, in Markdown (`pnpm exec nx docs github-wiki-to-md` regenerates it)
- `lib/`
  - `index.ts` — The `Wiki` class (the public API): opening, page readers, the Markdown export, META.md
  - `page.ts` / `page-reading.ts` — The `WikiPage` class, and the pages it reads
  - `build.ts` / `build-host.ts` / `routes.ts` / `outputs.ts` / `front-matter.ts` / `output-host.ts` / `redirects.ts` / `write.ts` / `errors.ts` / `options.ts` / `special.ts` — The export's parts
  - `format.ts` / `schema.ts` — The public entries besides the root: the format's vocabulary (including `SPECIAL_PAGES`), and the front matter schema
  - `language.ts` / `language-detector.ts` / `slugs.ts` — Language codes, the CLI's writing-system detector, and slugs
  - `git/` — The git access: `index.ts` (the `WikiGit` class), `walk.ts` (the one history walk), `support.ts`
  - `markdown/` — The dialect conversion: `names.ts`, `resolver.ts`, `ranges.ts`, `code-math.ts`, `html.ts`, `html-dom.ts`, `math.ts`, `render.ts`
  - `meta/` — The META.md model: `index.ts` (the `WikiMeta` class), `source.ts`, `row.ts`, `table.ts`, `legacy.ts`, `write.ts`, `rows.ts`, `redirects.ts`, `sync.ts`
- `test/`
  - `ruby/` — The Gollum compatibility check (`gollum.test.ts`) and its Ruby driver (`render.rb`)
  - `*.test.ts` — Unit tests of the module
