# compat

The earlier Ruby implementation of the converter, kept as a dev-only
differential oracle: it converts the same wiki to the same Markdown tree, so a
change to the TypeScript converter can be compared against it on the real
corpus. Nothing in the site's build uses it; `bundle exec rake build:md` runs
`bin/github-wiki-to-md.ts`.

It is installed and run through the repository's Gemfile (Bundler) and its own
tooling here: `bundle exec rake check:ruby` and `bundle exec rake test:ruby`.

The plan is to replace this oracle with a gollum-lib compatibility harness
(see TODO.md), then retire the Ruby code entirely.
