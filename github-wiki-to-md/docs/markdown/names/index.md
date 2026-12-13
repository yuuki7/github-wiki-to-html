[@wikinder/github-wiki](../../index.md) / markdown/names

# markdown/names

The dialect's vocabulary: name indexes, URL spelling, and the pipe and
image readings wikilinks share.

## Interfaces

| Interface | Description |
| ------ | ------ |
| [LinkIndex](interfaces/LinkIndex.md) | A wiki's names for lenient link lookup: pages and files, by exact and folded key. |

## Type Aliases

| Type Alias | Description |
| ------ | ------ |
| [LinkRoutes](type-aliases/LinkRoutes.md) | The URL prefix of each page, by slug, as linked from a page in one language. |

## Variables

| Variable | Description |
| ------ | ------ |
| [imageFileExtensions](variables/imageFileExtensions.md) | The image file extensions the wiki recognizes. |
| [rawTextElements](variables/rawTextElements.md) | Elements whose contents are not markup (raw text and RCDATA): wikilinks inside them must not be rewritten. |
| [wikilinkPattern](variables/wikilinkPattern.md) | No length cap on the tag body: gollum sets none, and the label of a piped link can legitimately run long. The negated class keeps the scan linear, and a match can never span lines. A body containing brackets is not a wikilink at all. |

## Functions

| Function | Description |
| ------ | ------ |
| [buildLinkIndex](functions/buildLinkIndex.md) | The lenient name index for a wiki's pages and assets. |
| [escapeMarkdownText](functions/escapeMarkdownText.md) | Text safe inside a Markdown link label. |
| [escapeUrlPath](functions/escapeUrlPath.md) | encodeURIComponent: the one spelling of a path segment. |
| [imageParts](functions/imageParts.md) | An image's target and alt: the second pipe part, or the file name. |
| [indexLookup](functions/indexLookup.md) | Exact spelling first, then the folded key. |
| [isImageTarget](functions/isImageTarget.md) | Whether a wikilink names an image, by extension alone. |
| [isTocLiteral](functions/isTocLiteral.md) | Whether a wikilink body is a literal TOC marker, left as written. |
| [linkDestination](functions/linkDestination.md) | A URL as a Markdown destination, angle-bracketed only when it must be. |
| [pipeParts](functions/pipeParts.md) | A wikilink's pipe parts, stripped, trailing empties dropped. |
