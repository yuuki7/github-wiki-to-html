# test/ruby

The Gollum compatibility oracle, and the only Ruby left in the repository.

`oracle/render.rb` renders every Markdown page of the wiki with the real
gollum-lib, and the converter's Markdown for the same page with the same
Markdown engine gollum uses. `test/ruby/gollum.test.ts` compares the two
documents by meaning (`pnpm exec nx test-compat`), so the TypeScript converter
is checked against the implementation whose dialect it reproduces.

It needs the wiki submodule, converted Markdown behind it
(`pnpm exec nx build-convert`) and the Ruby gems (`pnpm exec nx compat-setup`).
It is never part of the unit suite.
