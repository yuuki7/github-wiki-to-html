# github-wiki-to-html

[WIP] Convert GitHub Wiki to HTML

> [!NOTE]
> This repository is a **throwaway prototype**; the production project begins in April 2027. We change direction or redesign from scratch at any time based on rational thinking grounded in new discoveries or experiments.

## Directory structure

- `.bundle/config` — Bundler config for project-local gem installation
- `data/`
  - `md/` — GFM converted from wiki; `github-wiki-to-md`'s output and `md-to-html`'s input
  - `translations/` — Translated GFM by agents
  - `wiki/` — Test wiki repo as submodule; `github-wiki-to-md`'s input
  - `site.json` — Site metadata
- `github-wiki-to-md/` — Wiki to GFM converter
  - `src/` — TypeScript converter: the CLI, the git history, the META.md sync, the dialect rewriting
  - `test/` — Vitest tests for the TypeScript converter
  - `bin/`, `lib/`, `sig/`, `docs/`, `test/` (Ruby) — the earlier Ruby implementation, kept as the differential oracle until the gollum-lib compatibility harness in `compat/` replaces it
- `md-to-html/` — GFM to HTML converter (TypeScript); see `md-to-html/ARCHITECTURE.md`
  - `app/` — Next.js app router
  - `components/` — React components
  - `lib/` — TS modules
  - `out/` — Built static site
  - `public/` — Static assets
  - `scripts/` — Build scripts
  - `test/` — Vitest and Playwright tests
- `.gitignore` — Paths excluded from Git
- `.gitmodules` — Submodule definition for `data/wiki/`
- `.pnpmfile.mjs` — pnpm install hook to redirect Stryker's TS to 6
- `AGENTS.md` — Guidance for agents
- `Gemfile` — Ruby dependencies
- `Gemfile.lock` — Locked Ruby dependency versions
- `LICENSE` — License file
- `README.md` — This file
- `Rakefile` — Rake tasks
- `TODO.md` — TODO list
- `nx.json` — Nx workspace settings
- `package.json` — NPM dependencies
- `pnpm-lock.yaml` — Locked NPM dependency versions
- `pnpm-workspace.yaml` — pnpm workspace settings
- `project.json` — Nx targets for TS

## Usage

All commands in this project run through Rake; the tasks are defined in the `Rakefile`. Do not call `bundle install` or `pnpm install` directly. Do not call commands directly through `bundle exec`, `pnpm dlx` or `pnpm run` either.

* `bundle exec rake setup`
Installs Ruby & NPM dependencies and the RBS collection; run it first, before the other commands, and again whenever the dependency files change. `bundle exec rake` on its own is a synonym for this task.
  * `bundle exec rake setup:ruby`
  Installs the Ruby dependencies and the RBS collection only.
  * `bundle exec rake setup:ts`
  Installs the NPM dependencies and the browser only.
* `bundle exec rake check`
Runs linter and type checks.
  * `bundle exec rake check:ruby`
  Runs the Ruby linter and type checks only.
  * `bundle exec rake check:ts`
  Runs the TypeScript-side lint, type, export and format checks only.
* `bundle exec rake format:ts`
Formats the TypeScript source through the Nx formatter target.
* `bundle exec rake test`
Runs the RSpec and TypeScript unit tests.
  * `bundle exec rake test:ruby`
  Runs the RSpec tests only.
  * `bundle exec rake test:ts`
  Runs the TypeScript unit tests only: the site's and the converter's.
  * `bundle exec rake test:ts:changed`
  Runs only the unit tests affected by the files changed since HEAD, following the import graph. A loop accelerator for editing, not a gate: dependencies the graph cannot see (fixture data, `data/site.json`, tests that scan the whole tree) are missed, so the full `test:ts` still runs before a commit.
  * `bundle exec rake test:browser`
  Runs the browser tests only. They run against the built site, so `bundle exec rake build` must be run first.
  * `bundle exec rake test:browser:changed`
  Runs only the browser test files changed since HEAD. A loop accelerator, not a gate.
  * `bundle exec rake test:ts:coverage`
  Runs the unit tests with coverage of `lib/`. The thresholds are a floor, not a goal: adequacy is measured by mutation testing.
  * `bundle exec rake test:ts:mutation`
  Runs mutation testing over `lib/` and the MathJax config script. Periodic only; not part of `bundle exec rake test`.
  * `bundle exec rake test:ts:snapshot`
  Compares every exported page of the built site with the snapshots in `md-to-html/test/snapshot/__snapshots__/`. The snapshots are a local baseline, not committed: for a change that must not change the output, run `bundle exec rake build` and `bundle exec rake test:ts:snapshot:update` on the clean tree first to capture the baseline, then build again after the change and run this task to compare. Capture the baseline before the change, never after it: do not capture or re-capture it after the change to make a failing comparison pass. The check is manual, for that class of change only; it is not part of `bundle exec rake test`.
* `bundle exec rake build`
Converts wiki to HTML site. This reads the wiki submodule, `data/translations/` and `data/site.json`. As side effects, the conversion synchronizes the wiki's `META.md` and regenerates `data/md/` and `.cache/head`; review those changes after building.
  * `bundle exec rake build:md`
  Converts the wiki to Markdown only.
  * `bundle exec rake build:site`
  Builds the site from the converted Markdown only. `bundle exec rake build:md` must have been run at least once beforehand.
* `bundle exec rake docs`
Builds docs.
* `bundle exec rake server`
Starts preview server.

For a change that only touches the frontend, `bundle exec rake check:ts test:ts build:site` runs just the check, the tests and the build for that side (but `bundle exec rake build:md` must have been run at least once beforehand).

Ruby ~> 4.0 and Node.js >= 26 are required; the requirements are recorded in the `Gemfile` and `package.json`.

## Overview

This project aims to create an internal tool to convert the Wikinder GitHub Wiki to a static HTML site. It can work with any GitHub Wiki, although we do not offer support for external use.

GitHub Wiki originally ran on Gollum, a Ruby wiki system developed by GitHub. The two have since diverged; GitHub Wiki's current backend is proprietary, while Gollum continues as a compatible implementation. Gollum's newer features (such as `__TOC__` and subdirectories) are not reflected in GitHub Wiki.

```mermaid
graph TD
    A["GitHub Wiki (Markdown files)"] -->|"Wikinder::GitHub::Wiki (Ruby)"| B["GFM with YAML front matter"]
    B -->|"Next.js (TypeScript)"| C["Static HTML site"]
```

We only support Markdown articles.

We are considering converting GitHub Wiki Markdown (including the internal link syntax `[[...]]`) to GFM with YAML front matter, and then converting the GFM to HTML with a static site generator (SSG). This makes the wiki article files more interchangeable.

The Ruby library `gollum-lib` offers no readable API for Markdown-to-Markdown conversion, so we are considering building a separate, compatible Ruby module from a copy of its code (which would also make it easier to port to other languages).

For the SSG, we use Next.js (React), which is written in TypeScript.

An article URL looks like `/Hello-world`. Its Japanese translation is at `/ja/Hello-world`. So the original is at the root, and a translation starts with its language code. The translations are written by a coding agent and supplied as data under `data/translations/`. See `data/translations/README.md` for details.

## Development

This project uses the following tools for maintainability:

- RuboCop: Ruby linter and formatter.
- RBS & Steep: Ruby type checking.
- Oxfmt: HTML/CSS/JS/TS formatter.
- Nx: Task runner for the TypeScript side; its targets are in `project.json`.
- TypeScript: Every TypeScript project's type checking; its unit tests run on Vitest.
- es-git: Native git bindings (libgit2) for the converter, in TypeScript.

### Test design

- Ground truth stands outside the implementation. Tests are written from the specification, from behaviour verified on the real GitHub Wiki, and from fixtures — never from the implementation's current output. A test that would pass unchanged against a wrong implementation is not a test.
- Behaviour is pinned at boundaries: URL semantics, the pipeline's output shapes, the DOM contracts. Tests that reach into internals break under refactoring and are not written; where a module cannot be imported by the test runner at all (a framework import in the way), the seam is moved so the boundary can be pinned, as with the pipeline's anchor component.
- Adequacy is measured, not judged. `bundle exec rake test:ts:mutation` runs Stryker over the files named in `md-to-html/stryker.config.ts` and reports a mutation score; the baseline and the equivalent mutants are recorded in that file. It runs periodically, not in the check chain — minutes, not seconds.
- Property-based tests (fast-check) stand beside the example tests for the pure cores: the examples pin the readings that matter, the properties pin the shape for every generated input.
- Layers and budgets. The unit suite is the iteration loop: budget 15 seconds (measured 9.5 seconds, 2026-12-07). The browser suite runs against the built site: budget 2 minutes (measured 65–75 seconds). The corpus layer is thin by design: the whole-export invariant in `md-to-html/test/browser/export.spec.ts`, and the fixture pages named in `md-to-html/test/browser/fixture-pages.ts`, whose relied-upon properties the tests that rely on them assert as preconditions, so a changed fixture fails as a broken fixture, not as broken code. A change that pushes a suite past its budget is a design question, not a nuisance.
