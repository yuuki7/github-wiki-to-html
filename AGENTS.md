# Instructions for coding agents

## Build and test commands

See `README.md` (Usage) for the commands themselves; this section only adds what the README does not say.

- With no task, `bundle exec rake` runs the default setup task; it is not a build.
- `bundle exec rake check:ruby` also regenerates `github-wiki-to-md/sig/generated/` from the inline annotations in `github-wiki-to-md/lib/`; commit the regeneration together with the `github-wiki-to-md/lib/` change.
- Temporarily ignore RuboCop Metrics offenses; do not ignore any other offenses.
- After `bundle exec rake build:md`, inspect its source-side effects: the wiki's `META.md`, `data/md/` and `.cache/head`.
- A missing-translation failure in `bundle exec rake build:site` may reflect a stale or incomplete `data/md/`; check the full `bundle exec rake build` path before attributing the failure to the tracked translation sources.
- Do not run `bundle exec rake docs` unless asked; it regenerates the tracked `github-wiki-to-md/docs/` tree and bloats the diff. Keep diffs concise.
- Do not use raw `npm run build` as the project-level build command. Use the Rake task so its scope is explicit.
- For a change whose contract is that the output does not change (a refactor, a dependency update, a framework migration): build, then run `bundle exec rake test:ts:snapshot`; every exported page must match the canonical DOM stored in `md-to-html/test/snapshot/__snapshots__/`. When a change is meant to change the output, re-baseline with `bundle exec rake test:ts:snapshot:update` and review the snapshot diff like any other change; never update the snapshots to make a failing check pass without reading that diff. It is a manual check for that class of change only: not part of the test suites, and not a gate on changes that are meant to change the output.

Verification runs where the change was made: whoever produces a change runs the checks and tests for the side they changed (`bundle exec rake check:ruby` or `check:ts`; `test:ruby` or `test:ts`) in their own environment and reports what ran and the counts. The Mac is the acceptance seat, not a second verification seat: there, `bundle exec rake build` and a visual check of the preview server are the acceptance step, and re-running the checks and tests on the Mac adds nothing the producing environment did not already establish. Run the checks and tests on the Mac only when the change originated on the Mac itself (a local edit, a merge conflict resolution), when the producing environment could not run them in full, or when the build or the preview looks wrong.

Gotchas:

- Type information lives in `# rbs_inline:` annotations inside `github-wiki-to-md/lib/*.rb`, not in separate RBS files; keep them in sync with the code or `rake check:ruby` fails.
- Avoid `untyped` as much as possible.
- Keep inline type declarations from becoming verbose by defining type aliases in `github-wiki-to-md/sig/wikinder.rbs`.
- Signatures in `github-wiki-to-md/sig/` for a library (for example `rugged.rbs`) must match the library's actual API, independently of how this project uses it. Do not narrow a type to what the current call sites happen to need.
- Hand-written signatures in `github-wiki-to-md/sig/` for libraries that are not our own module (for example `gollum-lib.rbs` and `github/markup.rbs`) are kept even when nothing currently uses them. Do not remove them as dead code.
- Frontend source is under `md-to-html/`; TypeScript type checking uses `md-to-html/tsconfig.json`. Preserve its strictness, including `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`; do not weaken compiler options to silence errors.
- TypeScript tests live in `md-to-html/test/` and use Node's built-in test runner. Keep the test command in `package.json` and its Rake entry in sync.
- Tests run against fixtures the tests themselves construct, and the unit tests must pass in a fresh worktree with no build behind them. Never make a test depend on the generated `data/md/`, on a construct's presence in the test wiki, or on a third-party service being reachable: build the fixture, or serve the pinned package locally, instead. Browser tests run against the built site in `md-to-html/out/`, so build first, as the README says; what they assert about an element still comes from a fixture when the corpus may not contain the element.

The test design criteria are in the README (Development — Test design).

## How to judge behaviour

In order of precedence:

1. Behaviour Yuuki has empirically verified on the real GitHub Wiki
2. Local verification: running the code and reading sources such as the gollum-lib 6.1.0 and gollum-rugged_adapter 3.0 source code, vendored locally under `vendor/bundle/ruby/4.0.0/gems/` in each worktree
3. Our own reasonable behaviour, as an exception, where the GitHub Wiki or gollum-lib behaviour appears to be a bug or an edge case

- Verification is primarily local: reading source code such as gollum-lib and gollum-rugged_adapter and running commands. Verification against the live GitHub Wiki is done by Yuuki, not by agents. A search-engine summary is not evidence.
- Wiki editors are an uncontrolled general public, so all realistic and reasonable syntax must basically be supported.
- The test wiki (`github-wiki-to-html.wiki`, the `test-wiki` submodule at `data/wiki`) is only a test corpus. Never use the presence or absence of a construct in it as grounds for scope or severity.

Settled questions — do not re-litigate:

- `github-wiki-to-md/bin/convert.rb` is not type-checked, and adding it to a Steep target would not close any gap. RBS describes classes and modules; a top-level script's constants have no declarations (Steep reports them all as unknown constants), and the values the script passes to `Wiki.new` come from `JSON.parse`, whose result is untyped, so Steep cannot check that flow either.
- Wikilink pipe order is `[[Display|Target]]`; piped images are the reverse (`[[Path|Caption]]`). Verified against gollum-lib's own tests (positional parsing — `reverse_links` applies only to creole/mediawiki, and we support Markdown only) and consistent with live-wiki rendering.
- Rugged's `a.diff(b)` treats `a` as the old side, so `commit.diff(parent)` is chronologically reversed — the rename-map comment in `wiki.rb` is correct as written.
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
- Do not dismiss a point as mere design judgment; raise it as a design problem and consult Yuuki. Design is an important part of this project.
- When an answer contained an error, skip the apology and reconstruct the correct answer.
- Keep generated files and build side effects only when they are relevant to the requested change; inspect `git status` after Rake tasks.
- Commit and push only when Yuuki explicitly instructs it, and do not create a PR unless Yuuki explicitly asks. Until then, leave changes uncommitted so that everything lands in a single commit.
- Reports and consultation with Yuuki are in Japanese.
