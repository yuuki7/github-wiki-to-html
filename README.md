# github-wiki-to-html

[WIP] Convert GitHub Wiki to HTML

> [!NOTE]
> This repository is a **throwaway prototype**; the production project begins in April 2027. We change direction or redesign from scratch at any time based on rational thinking grounded in new discoveries or experiments.

## Directory structure

- `.bundle/config` — Ruby Bundler config for project-local gem installation
- `data/`
  - `md/` — GFM converted from wiki
  - `md-translations/` — Translated GFM by agents
  - `site.json` — Site metadata
- `github-wiki-to-md/` — Wiki to GFM converter
  - `README.md` — The `@wikinder/github-wiki` module's directory guide
  - `bin/github-wiki-to-md.ts`
  - `docs/` — Generated API documentation (Markdown)
  - `lib/` — `@wikinder/github-wiki` module's source
  - `test/`
    - `fixtures/test-wiki/` — Test GitHub Wiki as submodule
    - `ruby/` — Gollum compatibility test
  - `typedoc.config.ts` — API documentation settings
- `lint/`
  - `comment-rules.ts` — Local Oxlint rule: no detached comment blocks
  - `comment-rules.test.ts` — The rule's unit tests
  - `tsconfig.json` — TypeScript settings for `lint/`
- `md-to-html/` — GFM to HTML converter
  - `src/` — Next.js source
  - `public/` — Static assets
  - `scripts/` — Build scripts
  - `test/`
    - `browser/` — Playwright browser tests
    - `snapshot/` — The on-demand export snapshot check
    - `unit/` — Vitest unit tests, with their fixtures
  - `out/` — Built static site
- `.gitignore` — Paths excluded from Git
- `.gitmodules` — Submodule definition for `github-wiki-to-md/test/fixtures/test-wiki/`
- `.oxfmtignore` — Oxfmt ignore list (empty: nothing is ignored)
- `.pnpmfile.mjs` — pnpm install hook giving Stryker, TypeDoc and eslint-plugin-tsdoc their own TypeScript 6
- `AGENTS.md` — Guidance for agents
- `Gemfile` — Ruby dependencies
- `Gemfile.lock` — Locked Ruby dependency versions
- `LICENSE` — License file
- `README.md` — This file
- `TODO.md` — TODO list
- `knip.json` — Unused-code check settings
- `nx.json` — Nx workspace settings
- `oxlint.json` — Linter settings
- `package.json` — NPM dependencies
- `pnpm-lock.yaml` — Locked NPM dependency versions
- `pnpm-workspace.yaml` — pnpm workspace settings
- `project.json` — Nx targets for the workspace

## Usage

The tasks are Nx targets in each project's `project.json`; run them through Nx (`pnpm exec nx <target> <project>`). Install the dependencies with the setup target rather than by hand, and run it again whenever the dependency files change.

- `pnpm exec nx setup workspace`
  Installs the NPM and Ruby dependencies.
- `pnpm exec nx check md-to-html` / `pnpm exec nx check github-wiki-to-md`
  Runs one project's linter, type and format checks, plus the workspace tooling check; the module's check also verifies the generated API documentation is fresh.
- `pnpm exec nx check workspace`
  Checks the workspace tooling: the lint rule (with its tests) and the root configuration files.
- `pnpm exec nx format md-to-html` / `pnpm exec nx format github-wiki-to-md` / `pnpm exec nx format workspace`
  Formats one project's source and configuration files, or the workspace tooling and root configuration files.
- `pnpm exec nx test md-to-html` / `pnpm exec nx test github-wiki-to-md` / `pnpm exec nx test workspace`
  Runs one project's unit tests, or the lint rule's tests.
  - `… test-changed <project>`
    Runs only the unit tests affected by the files changed since HEAD (a loop accelerator, not a gate).
  - `… test-coverage <project>`
    Runs the unit tests with coverage. The thresholds are a floor, not a goal: adequacy is measured by mutation testing.
  - `… test-mutation <project>`
    Runs mutation testing. Periodic only; not part of `test`.
  - `… test-ruby github-wiki-to-md`
    Runs the Gollum compatibility check (needs the wiki submodule, converted Markdown and the Ruby gems).
  - `… test-browser md-to-html`
    Runs the browser tests against the built site (the target builds it first).
  - `… test-browser-changed md-to-html`
    Runs only the browser test files changed since HEAD (a loop accelerator, not a gate).
  - `… test-snapshot md-to-html` / `test-snapshot-update md-to-html`
    Compares every exported page of the built site with the snapshots, or captures them. The snapshots are a local baseline, not committed: capture the baseline on the clean tree before a change that must not change the output, never after it.
- `pnpm exec nx convert github-wiki-to-md`
  Converts the wiki to Markdown. As side effects it synchronizes the wiki's `META.md`, regenerates `data/md/` and records the wiki HEAD in `.cache/head`; review those changes afterwards.
- `pnpm exec nx build md-to-html`
  Builds the site from the converted Markdown.
- `pnpm exec nx run-many -t convert build --parallel=1`
  Converts the wiki, then builds the site.
- `pnpm exec nx server md-to-html`
  Starts the preview server.
- `pnpm exec nx docs github-wiki-to-md`
  Regenerates the API documentation in `github-wiki-to-md/docs/` from the package's exports.
- `pnpm exec nx check-exports workspace`
  Checks the workspace for unused files, exports and dependencies.

Node.js v26 and Ruby v4 are required; the requirements are recorded in the `Gemfile` and `package.json`.

## Overview

This project aims to create an internal tool to convert the Wikinder GitHub Wiki to a static HTML site. It can work with any GitHub Wiki, although we do not offer support for external use.

GitHub Wiki originally ran on Gollum, a Ruby wiki system developed by GitHub. The two have since diverged; GitHub Wiki's current backend is proprietary, while Gollum continues as a compatible implementation. Gollum's newer features (such as `__TOC__` and subdirectories) are not reflected in GitHub Wiki.

```mermaid
graph TD
    A["GitHub Wiki Markdown files"] -->|"@wikinder/github-wiki module"| B["GFM with YAML front matter"]
    B -->|"Next.js"| C["Static HTML site"]
```

We only support Markdown articles.

We convert GitHub Wiki Markdown (including the internal link syntax `[[...]]`) to GFM with YAML front matter, and then convert the GFM to HTML with a static site generator (SSG). This makes the wiki articles more interchangeable.

The Ruby `gollum-lib` module offers no readable API for Markdown-to-Markdown conversion. That conversion is done by our own Gollum-compatible TS module, `@wikinder/github-wiki`.

For the SSG, we use Next.js.

An article URL looks like `/bear`. Its Japanese translation is at `/ja/bear`. So the original is at the root, and a translation starts with its language code. The translations are written by a coding agent and supplied as data under `data/md-translations/` (see `AGENTS.md` for the format).

## Development

This project uses the following tools for maintainability:

- pnpm: Package manager.
- Nx: Task runner.
- TypeScript v7: Type checking.
- Oxlint & Oxfmt: TS linter and formatter.
- Vitest: Unit tests.
- fast-check: Property-based tests.
- Stryker: Mutation testing.
- Playwright: Browser tests.
- Zod: Runtime validation of external data.
- XState: The frame's assistant-placement state machine.
- Tailwind: The stylesheet's utilities.

### Test design

- Ground truth stands outside the implementation. Tests are written from the specification, from behaviour verified on the real GitHub Wiki, and from fixtures — never from the implementation's current output. A test that would pass unchanged against a wrong implementation is not a test.
- Behaviour is pinned at boundaries: URL semantics, the pipeline's output shapes, the DOM contracts. Tests that reach into internals break under refactoring and are not written; where a module cannot be imported by the test runner at all (a framework import in the way), the seam is moved so the boundary can be pinned, as with the pipeline's anchor component.
- Adequacy is measured, not judged. `pnpm exec nx test-mutation` runs Stryker over the files named in `stryker.config.ts` and reports a mutation score; no baseline is recorded for the current tree yet; that file is where the next periodic run records it, with the equivalent mutants triaged then. It runs periodically, not in the check chain — minutes, not seconds.
- Property-based tests (fast-check) stand beside the example tests for the pure cores: the examples pin the readings that matter, the properties pin the shape for every generated input.
- Layers and budgets. The unit suite is the iteration loop: budget 15 seconds (measured 3 seconds). The browser suite runs against the built site: budget 2 minutes (measured 65–75 seconds). The corpus layer is thin by design: the whole-export invariant in `test/browser/export.spec.ts`, and the fixture pages named in `AGENTS.md`, two of whose relied-upon properties the tests assert as preconditions, so a changed fixture fails as a broken fixture, not as broken code; the rest are conventions the manifest keeps visible. A change that pushes a suite past its budget is a design question, not a nuisance.
