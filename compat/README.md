# compat

The earlier Ruby implementation of the converter, kept as a dev-only
differential oracle: it converts the same wiki to the same Markdown tree, so a
change to the TypeScript converter can be compared against it on the real
corpus. Nothing in the site's build uses it; `pnpm exec nx build-convert` runs
`bin/github-wiki-to-md.ts`.

It is installed and run through the repository's Gemfile (Bundler) and its own
tooling here: `pnpm exec nx check-ruby` and `pnpm exec nx compat-test`.

The plan is to replace this oracle with a gollum-lib compatibility harness
(see TODO.md), then retire the Ruby code entirely.
