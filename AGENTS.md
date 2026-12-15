# Instructions for coding agents

## Build and test commands

See `README.md` (Usage) for the commands themselves; this section only adds what the README does not say.

- The side effects listed under `pnpm exec nx build md-to-html` in the README already happen at `pnpm exec nx convert github-wiki-to-md`; inspect them then.
- A missing-translation failure in `pnpm exec nx build md-to-html` may reflect a stale or incomplete `data/md/`; check the full `pnpm exec nx run-many -t convert build --parallel=1` path before attributing the failure to the tracked translation sources.

Verification runs where the change was made: whoever produces a change runs the checks and tests (`pnpm exec nx check <project>` and `pnpm exec nx test <project>`, plus `pnpm exec nx test-ruby github-wiki-to-md` when the oracle is involved) in their own environment and reports what ran and the counts. The Mac is the acceptance seat, not a second verification seat: there, `pnpm exec nx build md-to-html` and a visual check of the preview server are the acceptance step, and re-running the checks and tests on the Mac adds nothing the producing environment did not already establish. Run the checks and tests on the Mac only when the change originated on the Mac itself (a local edit, a merge conflict resolution), when the producing environment could not run them in full, or when the build or the preview looks wrong.

Gotchas:

- The two TypeScript projects are `md-to-html/` (the site: routes in `src/app/`, views in `src/components/`, build scripts in `scripts/`) and `github-wiki-to-md/` (the `@wikinder/github-wiki` module itself, sources in `lib/` and the CLI in `bin/github-wiki-to-md.ts`). The workspace tooling (the local Oxlint rule in `lint/` and the root configuration files) is the `workspace` project's targets. Type checking uses each project's `tsconfig.json`. Preserve their strictness, including `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`; do not weaken compiler options to silence errors.
- `github-wiki-to-md/docs/` is generated API documentation (Markdown, from the package's exports): never edit it by hand. Regenerate it with `pnpm exec nx docs github-wiki-to-md` after changing the public surface. Leaving it stale between regenerations is acceptable; `pnpm exec nx check-docs github-wiki-to-md` reports whether it is current, and nothing runs that check for you.
- TypeScript tests live in `md-to-html/test/` (unit, browser and snapshot), `github-wiki-to-md/test/` (the module, and the Ruby oracle under `test/ruby/`) and `lint/` (the lint rule), and run on Vitest. The TypeScript side's tasks are Nx targets in `project.json`; keep them in sync.
- Tests run against fixtures the tests themselves construct, and the unit tests must pass in a fresh worktree with no build behind them. Never make a test depend on the generated `data/md/`, on a construct's presence in the test wiki, or on a third-party service being reachable: build the fixture, or serve the pinned package locally, instead. Browser tests run against the built site in `md-to-html/out/`, so build first, as the README says; what they assert about an element still comes from a fixture when the corpus may not contain the element.

Translations: `data/md-translations/<language>/<Slug>.md`, one directory per
language, one file per original page, named by its slug (`Home.md` and
`_Footer.md` for the special pages). The body is GFM, translated from
`data/md/`, never wiki dialect. A file may start with YAML front matter; only
`title` is read. Internal Markdown links are re-routed to the translation's
language when the page is built (raw HTML anchors are not). Author and dates come
from the original page, not the translation file. The site build fails on a
language the site does not support, a slug with no original, a translation in the
original's own language, or a special restated in its own language.

Browser-test fixtures: the specs open a few corpus pages and rely on specific
properties of them. Two are asserted as preconditions (`fixturePrecondition`),
so a changed fixture fails as a broken fixture; the rest are conventions, listed
here so a wiki edit does not break a spec silently.

- `/Wikinder`: ordinary article, translated, `/ar/Wikinder` right-to-left. Frame, navigation, menu, header, layout, style and assistant specs.
- `/Bear-arithmetic`: Expressive Code copy button (precondition), TOC depths 2-3, a table, prose spacing. Interaction, menu, layout and style specs.
- `/LilyPond-sheet-music`: long enough to scroll, wide content. Assistant, interaction, window and layout specs.
- `/Ultimate-math-formulas`: inline dollar math `$...$` (precondition); Euler typesetting is asserted as a result.
- `/Next-prime-after-11-is-1111111111111111111`: inline code inside a table cell, for the code-size ratio.
- `/`, `/ja`, `/de`, `/zh`, `/zh-hant`, `/ar`: the six language home pages, for coverage.
- `/Anemone`: Chinese original served at the root; the home list links `/en/Anemone`. Navigation.

The test design criteria are in the README (Development — Test design).

## How to judge behaviour

In order of precedence:

1. Behaviour yuuki has empirically verified on the real GitHub Wiki
2. Local verification: running the code and reading sources such as the gollum-lib 6.1.0 and gollum-rugged_adapter 3.0 source code, vendored locally under `vendor/bundle/ruby/4.0.0/gems/` in each worktree
3. Our own reasonable behaviour, as an exception, where the GitHub Wiki or gollum-lib behaviour appears to be a bug or an edge case

- Verification is primarily local: reading source code such as gollum-lib and gollum-rugged_adapter and running commands. Verification against the live GitHub Wiki is done by yuuki, not by agents. A search-engine summary is not evidence.
- Wiki editors are an uncontrolled general public, so all realistic and reasonable syntax must basically be supported.
- The test wiki (`github-wiki-to-html.wiki`, the `test-wiki` submodule at `github-wiki-to-md/test/fixtures/test-wiki`) is only a test corpus. Never use the presence or absence of a construct in it as grounds for scope or severity.

Settled questions — do not re-litigate:

- Wikilink pipe order is `[[Display|Target]]`; piped images are the reverse (`[[Path|Caption]]`). Verified against gollum-lib's own tests (positional parsing — `reverse_links` applies only to creole/mediawiki, and we support Markdown only) and consistent with live-wiki rendering.
- For local tests with gollum-lib, its Markdown renderer must be replaced with commonmarker 2.x. github-markup 4.0.1 (a gollum-lib 6.1.0 dependency) calls `CommonMarker.render_html`, but in commonmarker 2.x the class is `Commonmarker` and the method is `to_html`. Replace the whole `MARKDOWN_GEMS` hash so that no other renderer can be selected by fallback:

  ```ruby
  GitHub::Markup::Markdown::MARKDOWN_GEMS.replace(
    'commonmarker' => proc { |content, options: {}|
      Commonmarker.to_html(
        content,
        options: {
          render: { unsafe: true, hardbreaks: false, gfm_quirks: true, escaped_char_spans: false },
          extension: {
            math_dollars: true,
            math_code: true,
            strikethrough: true,
            tagfilter: true,
            table: true,
            autolink: true,
            tasklist: true,
            footnotes: true
          }
        },
        plugins: { syntax_highlighter: nil }
      )
    }
  )
  ```

## Working principles

- Work on the requested branch or worktree. Do not alter `main` for work assigned to another branch.
- Never parse HTML with regular expressions. Use a parser.
- A comment names a module by its role or symbol, not by file path: a path in a comment goes stale silently, and no standard tool checks it.
- For Markdown-to-Markdown conversion, judge the result after re-parsing it downstream, not from the output string alone.
- Review broadly first, deeply second. Tunnel vision on a single interesting point is the failure mode to guard against.
- Cite the source of every conclusion.
- Do not dismiss a point as mere design judgment; raise it as a design problem and consult yuuki. Design is an important part of this project.
- When an answer contained an error, skip the apology and reconstruct the correct answer.
- Keep generated files and build side effects only when they are relevant to the requested change; inspect `git status` after Nx tasks.
- Commit and push only when yuuki explicitly instructs it, and do not create a PR unless yuuki explicitly asks. Until then, leave changes uncommitted so that everything lands in a single commit.
- Reports and consultation with yuuki are in Japanese.
