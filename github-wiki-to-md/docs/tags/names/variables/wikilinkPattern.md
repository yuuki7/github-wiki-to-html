[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [tags/names](../index.md) / wikilinkPattern

# Variable: wikilinkPattern

> `const` **wikilinkPattern**: `RegExp`

Defined in: github-wiki-to-md/lib/tags/names.ts:41

No length cap on the tag body: gollum sets none, and the label of a piped link can legitimately
run long. The negated class keeps the scan linear, and a match can never span lines. A body
containing brackets is not a wikilink at all.
