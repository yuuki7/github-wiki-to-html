# github-wiki-to-html

[WIP] Convert GitHub Wiki to HTML

> [!NOTE]
> This repository is a **throwaway prototype**; the production project begins in April 2027. We change direction or redesign from scratch at any time based on rational thinking grounded in new discoveries or experiments.

## Directory structure

- `.config/` — Tool configuration: the oxlint and oxfmt settings, the Vitest configs, Playwright, Stryker and knip
- `app/` — Next.js app router
- `bin/` — `github-wiki-to-md.ts`, the converter CLI
- `compat/` — The earlier Ruby implementation of the converter, kept as a dev-only differential oracle (with its RBS signatures, YARD docs and RSpec tests)
- `components/` — React components
- `data/`
  - `md/` — GFM converted from the wiki: the converter's output and the site's input
  - `translations/` — Translated GFM by agents
  - `wiki/` — Test wiki repository as a git submodule: the converter's input
  - `site.json` — Site metadata
- `lib/` — TypeScript modules: the site's (`pages/`, `pipeline/`, `routing/`, `i18n/`, `frame/`, `ai/`, `platform/`, `view/`) and the converter's (`converter/`)
- `public/` — Static assets, served as they are
- `scripts/` — Build scripts
- `test/` — Vitest unit tests (the site's, the converter's) and Playwright browser tests
- `out/` — The built static site
- `.gitignore` / `.gitmodules` / `.pnpmfile.mjs` — Repository settings that git or pnpm reads from the root
- `AGENTS.md` / `README.md` / `TODO.md` / `LICENSE` / `ARCHITECTURE.md` — Documents
- `Gemfile`, `Gemfile.lock` — The Ruby oracle's dependencies
- `next.config.ts`, `postcss.config.ts`, `tsconfig.json` — The Next.js project's own configuration (the framework reads these from the root)
- `nx.json`, `project.json` — Nx workspace and target settings
- `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` — NPM dependencies

## Usage

The tasks are Nx targets in `project.json`; run them through Nx (`pnpm exec nx <target>` resolves the one project of this workspace). Install the dependencies with the setup targets rather than by hand. Run `pnpm exec nx setup` first, and again whenever the dependency files change.

- `pnpm exec nx setup`
  Installs the Ruby & NPM dependencies and the RBS collection.
  - `pnpm exec nx setup-ts`
    Installs the NPM dependencies and the browser only.
  - `pnpm exec nx compat-setup`
    Installs the Ruby oracle's dependencies and the RBS collection only.
- `pnpm exec nx check`
  Runs the TypeScript linter and type checks.
  - `pnpm exec nx check-ruby`
    Runs the Ruby oracle's linter and type checks.
  - `pnpm exec nx check-all`
    Runs both.
- `pnpm exec nx format`
  Formats the TypeScript source.
- `pnpm exec nx test`
  Runs the TypeScript unit tests (the site's and the converter's).
  - `pnpm exec nx test-changed`
    Runs only the unit tests affected by the files changed since HEAD (a loop accelerator, not a gate).
  - `pnpm exec nx test-coverage`
    Runs the unit tests with coverage of `lib/`. The thresholds are a floor, not a goal: adequacy is measured by mutation testing.
  - `pnpm exec nx test-mutation`
    Runs mutation testing over `lib/`. Periodic only; not part of `pnpm exec nx test`.
  - `pnpm exec nx test-browser`
    Runs the browser tests. They run against the built site, so `pnpm exec nx build` must be run first.
  - `pnpm exec nx test-browser-changed`
    Runs only the browser test files changed since HEAD (a loop accelerator, not a gate).
  - `pnpm exec nx compat-test`
    Runs the Ruby oracle's tests.
  - `pnpm exec nx test-all`
    Runs the unit, browser and Ruby tests.
  - `pnpm exec nx test-snapshot` / `test-snapshot-update`
    Compares every exported page of the built site with the snapshots in `test/snapshot/__snapshots__/`, or captures them. The snapshots are a local baseline, not committed: for a change that must not change the output, build and capture the baseline on the clean tree first, then build again after the change and compare. Capture the baseline before the change, never after it.
- `pnpm exec nx build`
  Builds the site from the converted Markdown. As side effects, `build-convert` synchronizes the wiki's `META.md` and regenerates `data/md/` and `.cache/head`; review those changes after building.
  - `pnpm exec nx build-convert`
    Converts the wiki to Markdown only.
  - `pnpm exec nx build-all`
    Converts the wiki, then builds the site.
- `pnpm exec nx compat-docs`
  Builds the Ruby oracle's YARD docs.
  - `pnpm exec nx compat-docs-server`
    Starts the YARD server.
- `pnpm exec nx server`
  Starts the preview server.

For a change that only touches the frontend, `pnpm exec nx run-many -t check test build` runs the check, the tests and the build (but the wiki must have been converted at least once: `pnpm exec nx build-convert`).

Ruby ~> 4.0 and Node.js >= 26 are required; the requirements are recorded in the `Gemfile` and `package.json`.

## Overview

This project aims to create an internal tool to convert the Wikinder GitHub Wiki to a static HTML site. It can work with any GitHub Wiki, although we do not offer support for external use.

GitHub Wiki originally ran on Gollum, a Ruby wiki system developed by GitHub. The two have since diverged; GitHub Wiki's current backend is proprietary, while Gollum continues as a compatible implementation. Gollum's newer features (such as `__TOC__` and subdirectories) are not reflected in GitHub Wiki.

```mermaid
graph TD
    A["GitHub Wiki (Markdown files)"] -->|"Converter (TypeScript)"| B["GFM with YAML front matter"]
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
- Adequacy is measured, not judged. `pnpm exec nx test-mutation` runs Stryker over the files named in `.config/stryker.config.ts` and reports a mutation score; the baseline and the equivalent mutants are recorded in that file. It runs periodically, not in the check chain — minutes, not seconds.
- Property-based tests (fast-check) stand beside the example tests for the pure cores: the examples pin the readings that matter, the properties pin the shape for every generated input.
- Layers and budgets. The unit suite is the iteration loop: budget 15 seconds (measured 3 seconds, 2026-12-11). The browser suite runs against the built site: budget 2 minutes (measured 65–75 seconds). The corpus layer is thin by design: the whole-export invariant in `test/browser/export.spec.ts`, and the fixture pages named in `test/browser/fixture-pages.ts`, whose relied-upon properties the tests that rely on them assert as preconditions, so a changed fixture fails as a broken fixture, not as broken code. A change that pushes a suite past its budget is a design question, not a nuisance.
