[@wikinder/github-wiki](../../index.md) / wiki/front-matter

# wiki/front-matter

A page's front matter and rendered body: the YAML block the site reads, the
author and dates it carries, and the GFM the Markdown dialect becomes.

## Interfaces

| Interface | Description |
| ------ | ------ |
| [BodyHost](interfaces/BodyHost.md) | What a body render reads from the wiki. |
| [FrontMatterHost](interfaces/FrontMatterHost.md) | What front matter reads from the wiki. |

## Functions

| Function | Description |
| ------ | ------ |
| [pageFrontMatter](functions/pageFrontMatter.md) | A page's front matter: an article's, or a special page's. |
| [renderFrontMatter](functions/renderFrontMatter.md) | Front matter as the site reads it: the opening `---` line and the YAML; the caller closes it and leaves a blank line. Date values are quoted so they stay strings. |
| [renderPage](functions/renderPage.md) | One page's body as GFM. |
