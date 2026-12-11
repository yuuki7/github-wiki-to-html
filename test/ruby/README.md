# test/ruby

The Gollum compatibility oracle, and the only Ruby left in the repository.

`render.rb` renders every Markdown page of the wiki with the real gollum-lib,
and the lib's Markdown for the same page with the same Markdown engine gollum
uses. `gollum.test.ts` compares the two documents by meaning
(`pnpm exec nx test-ruby`), so `@wikinder/github-wiki` is checked against the
implementation whose dialect it reproduces. Each normalization the comparison
needs is named in the test.

It needs the wiki submodule, converted Markdown behind it
(`pnpm exec nx build-convert`) and the Ruby gems (`pnpm exec nx setup-ruby`).
It is never part of the unit suite.
