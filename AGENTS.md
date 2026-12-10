# Instructions for coding agents

## Build and test commands

See `README.md` (Usage) for the commands themselves; this section only adds what the README does not say.

- With no task, `bundle exec rake` runs setup, not a build.
- `bundle exec rake check:ruby` also regenerates `github-wiki-to-md/sig/generated/` from the inline annotations in `github-wiki-to-md/lib/`; commit the regeneration together with the `github-wiki-to-md/lib/` change.
- Temporarily ignore RuboCop Metrics offenses; do not ignore any other offenses.
- The side effects listed under `bundle exec rake build` in the README already happen at `bundle exec rake build:md`; inspect them then.
- A missing-translation failure in `bundle exec rake build:site` may reflect a stale or incomplete `data/md/`; check the full `bundle exec rake build` path before attributing the failure to the tracked translation sources.
- Do not run `bundle exec rake docs` unless asked; it regenerates the tracked `github-wiki-to-md/docs/` tree and bloats the diff. Keep diffs concise.

Verification runs where the change was made: whoever produces a change runs the checks and tests for the side they changed (`bundle exec rake check:ruby` or `check:ts`; `test:ruby` or `test:ts`) in their own environment and reports what ran and the counts. The Mac is the acceptance seat, not a second verification seat: there, `bundle exec rake build` and a visual check of the preview server are the acceptance step, and re-running the checks and tests on the Mac adds nothing the producing environment did not already establish. Run the checks and tests on the Mac only when the change originated on the Mac itself (a local edit, a merge conflict resolution), when the producing environment could not run them in full, or when the build or the preview looks wrong.

Gotchas:

- Type information lives in `# rbs_inline:` annotations inside `compat/lib/*.rb`, not in separate RBS files; keep them in sync with the code or `rake check:ruby` fails.
- Avoid `untyped` as much as possible.
- Keep inline type declarations from becoming verbose by defining type aliases in `compat/sig/wikinder.rbs`.
- Signatures in `compat/sig/` for a library (for example `rugged.rbs`) must match the library's actual API, independently of how this project uses it. Do not narrow a type to what the current call sites happen to need.
- Hand-written signatures in `compat/sig/` for libraries that are not our own module (for example `gollum-lib.rbs` and `github/markup.rbs`) are kept even when nothing currently uses them. Do not remove them as dead code.
- The TypeScript source is at the repository root: the site in `app/`, `components/`, `lib/`, `scripts/`; the converter in `lib/converter/`, with its CLI in `bin/github-wiki-to-md.ts`. Type checking uses the root `tsconfig.json`. Preserve its strictness, including `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`; do not weaken compiler options to silence errors.
- TypeScript tests live in `test/` (unit, site and converter alike) and `test/browser/` (Playwright), and run on Vitest. The TypeScript side's tasks are Nx targets in `project.json`; keep them and their Rake entries in sync.
- Tests run against fixtures the tests themselves construct, and the unit tests must pass in a fresh worktree with no build behind them. Never make a test depend on the generated `data/md/`, on a construct's presence in the test wiki, or on a third-party service being reachable: build the fixture, or serve the pinned package locally, instead. Browser tests run against the built site in `out/`, so build first, as the README says; what they assert about an element still comes from a fixture when the corpus may not contain the element.

The test design criteria are in the README (Development — Test design).

## How to judge behaviour

In order of precedence:

1. Behaviour yuuki has empirically verified on the real GitHub Wiki
2. Local verification: running the code and reading sources such as the gollum-lib 6.1.0 and gollum-rugged_adapter 3.0 source code, vendored locally under `vendor/bundle/ruby/4.0.0/gems/` in each worktree
3. Our own reasonable behaviour, as an exception, where the GitHub Wiki or gollum-lib behaviour appears to be a bug or an edge case

- Verification is primarily local: reading source code such as gollum-lib and gollum-rugged_adapter and running commands. Verification against the live GitHub Wiki is done by yuuki, not by agents. A search-engine summary is not evidence.
- Wiki editors are an uncontrolled general public, so all realistic and reasonable syntax must basically be supported.
- The test wiki (`github-wiki-to-html.wiki`, the `test-wiki` submodule at `data/wiki`) is only a test corpus. Never use the presence or absence of a construct in it as grounds for scope or severity.

Settled questions — do not re-litigate:

- The converter's CLI is `bin/github-wiki-to-md.ts`, type-checked like the rest of the TypeScript. The settled note below still describes the Ruby script kept as an oracle in `compat/`: `compat/bin/github-wiki-to-md.rb` is not type-checked, and adding it to a Steep target would not close any gap. RBS describes classes and modules; a top-level script's constants have no declarations (Steep reports them all as unknown constants), and the values the script passes to `Wiki.new` come from `JSON.parse`, whose result is untyped, so Steep cannot check that flow either.
- Wikilink pipe order is `[[Display|Target]]`; piped images are the reverse (`[[Path|Caption]]`). Verified against gollum-lib's own tests (positional parsing — `reverse_links` applies only to creole/mediawiki, and we support Markdown only) and consistent with live-wiki rendering.
- Rugged's `a.diff(b)` treats `a` as the old side, so `commit.diff(parent)` is chronologically reversed — the rename-map comment in `compat/lib/wikinder/github/wiki/history.rb` is correct as written. The TypeScript converter reads the same diffs chronologically (`diffTreeToTree(parent, commit)`).
- CommonMarker 2.x `source_position` values are 1-based byte columns; `end_column` is the column of the last byte, inclusive.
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
- For Markdown-to-Markdown conversion, judge the result after re-parsing it downstream, not from the output string alone.
- Review broadly first, deeply second. Tunnel vision on a single interesting point is the failure mode to guard against.
- Cite the source of every conclusion.
- Do not dismiss a point as mere design judgment; raise it as a design problem and consult yuuki. Design is an important part of this project.
- When an answer contained an error, skip the apology and reconstruct the correct answer.
- Keep generated files and build side effects only when they are relevant to the requested change; inspect `git status` after Rake tasks.
- Commit and push only when yuuki explicitly instructs it, and do not create a PR unless yuuki explicitly asks. Until then, leave changes uncommitted so that everything lands in a single commit.
- Reports and consultation with yuuki are in Japanese.
