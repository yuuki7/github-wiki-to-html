[@wikinder/github-wiki](../../index.md) / wiki/front-matter

# wiki/front-matter

A page's front matter and its rendered body: the block the site reads,
and the author and dates it carries.

## Functions

| Function | Description |
| ------ | ------ |
| [authorAndDates](functions/authorAndDates.md) | A page's author and dates: its META row, or git history; with neither, the build fails. |
| [renderFrontMatter](functions/renderFrontMatter.md) | Front matter as the site reads it: the opening `---` line and the YAML; the caller closes it and leaves a blank line. Date values are quoted so they stay strings. |
| [renderPage](functions/renderPage.md) | One page's body as GFM. |
