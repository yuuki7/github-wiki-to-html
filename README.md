# github-wiki-to-html

[WIP] Convert GitHub Wiki to HTML

> [!NOTE]
> This repository is a **throwaway prototype**; the production project begins in April 2027. We change direction or redesign from scratch at any time based on rational thinking grounded in new discoveries or experiments.

## Directory structure

- `.bundle/config` — Ruby Bundler config for project-local gem installation
- `bin/github-wiki-to-md.ts` — Wiki -> GFM converter
- `data/`
  - `md/` — GFM converted from wiki
  - `translations/` — Translated GFM by agents
  - `wiki/` — Test wiki repo as submodule
  - `site.json` — Site metadata
- `lib/github-wiki/` — `@wikinder/github-wiki` module
- `src/` — Next.js source
  - `app/` — App router
  - `components/` — React components
- `out/` — Built static site
- `public/` — Static assets
- `scripts/` — Build scripts
- `test/`
  - `browser/` — Playwright browser tests
  - `ruby/` — The Gollum compatibility check and its Ruby driver
  - `snapshot/` — The on-demand export snapshot check
  - `unit/` — Vitest unit tests, with their fixtures
- `.gitignore` — Paths excluded from Git
- `.gitmodules` — Submodule definition for `data/wiki/`
- `.oxfmtignore` — Paths Oxfmt leaves alone
- `.pnpmfile.mjs` — pnpm install hook to redirect Stryker's TS to v6
- `AGENTS.md` — Guidance for agents
- `Gemfile` — Ruby dependencies
- `Gemfile.lock` — Locked Ruby dependency versions
- `LICENSE` — License file
- `README.md` — This file
- `TODO.md` — TODO list
- `knip.json` — Unused-code check settings
- `next.config.ts` — Next.js config
- `nx.json` — Nx workspace settings
- `oxlint.json` — Linter settings
- `package.json` — NPM dependencies
- `playwright.config.ts` — Browser-test settings
- `pnpm-lock.yaml` — Locked NPM dependency versions
- `pnpm-workspace.yaml` — pnpm workspace settings
- `postcss.config.ts` — PostCSS (Tailwind) configuration
- `project.json` — Nx targets for TS
- `stryker.config.ts` — Mutation-testing settings
- `tsconfig.json` — TS configuration
- `vitest.config.ts` / `vitest.export.config.ts` / `vitest.ruby.config.ts` — Test-runner settings (unit, export snapshot, Ruby oracle)

## Usage

The tasks are Nx targets in `project.json`; run them through Nx (`pnpm exec nx <target>` resolves the one project of this workspace). Install the dependencies with the setup targets rather than by hand. Run `pnpm exec nx setup` first, and again whenever the dependency files change.

- `pnpm exec nx setup`
  Installs the NPM and Ruby dependencies.
  - `pnpm exec nx setup-ts`
    Installs the NPM dependencies only.
  - `pnpm exec nx setup-ruby`
    Installs the Ruby dependencies only.
- `pnpm exec nx check`
  Runs the TypeScript linter and type checks.
- `pnpm exec nx format`
  Formats the TypeScript source.
- `pnpm exec nx test`
  Runs the TypeScript unit tests (the site's and the lib's).
  - `pnpm exec nx test-changed`
    Runs only the unit tests affected by the files changed since HEAD (a loop accelerator, not a gate).
  - `pnpm exec nx test-coverage`
    Runs the unit tests with coverage of `lib/` and `src/`. The thresholds are a floor, not a goal: adequacy is measured by mutation testing.
  - `pnpm exec nx test-mutation`
    Runs mutation testing over `lib/` and `src/`. Periodic only; not part of `pnpm exec nx test`.
  - `pnpm exec nx test-browser`
    Runs the browser tests against the built site (the target builds it first).
  - `pnpm exec nx test-browser-changed`
    Runs only the browser test files changed since HEAD (a loop accelerator, not a gate).
  - `pnpm exec nx test-all`
    Runs the unit and browser tests.
  - `pnpm exec nx test-snapshot` / `test-snapshot-update`
    Compares every exported page of the built site with the snapshots in `test/snapshot/__snapshots__/`, or captures them. The snapshots are a local baseline, not committed: for a change that must not change the output, build and capture the baseline on the clean tree first, then build again after the change and compare. Capture the baseline before the change, never after it.
- `pnpm exec nx build`
  Builds the site from the converted Markdown. As side effects, `build-convert` synchronizes the wiki's `META.md` and regenerates `data/md/` and `.cache/head`; review those changes after building.
  - `pnpm exec nx build-convert`
    Converts the wiki to Markdown only.
  - `pnpm exec nx build-all`
    Converts the wiki, then builds the site.
- `pnpm exec nx server`
  Starts the preview server.

For a change that only touches the frontend, `pnpm exec nx run-many -t check test build` runs the check, the tests and the build (but the wiki must have been converted at least once: `pnpm exec nx build-convert`).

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

An article URL looks like `/bear`. Its Japanese translation is at `/ja/bear`. So the original is at the root, and a translation starts with its language code. The translations are written by a coding agent and supplied as data under `data/translations/`. See `data/translations/README.md` for details.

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
