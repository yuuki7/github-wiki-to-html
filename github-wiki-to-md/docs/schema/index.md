[@wikinder/github-wiki](../index.md) / schema

# schema

The front matter of one content file, as the GFM export writes it, by page type. The one source of
truth for the shapes: the site's types are inferred from it, so a field cannot exist here and be
forgotten there.

## Type Aliases

| Type Alias | Description |
| ------ | ------ |
| [WikiArticleData](type-aliases/WikiArticleData.md) | One article's front matter, as parsed. |
| [WikiPageData](type-aliases/WikiPageData.md) | One content file's front matter, by page type. |

## Variables

| Variable | Description |
| ------ | ------ |
| [articleSchema](variables/articleSchema.md) | The front matter of one article. |
| [pageSchema](variables/pageSchema.md) | The front matter of one content file, by page type. |
| [redirectSchema](variables/redirectSchema.md) | The front matter of one redirect. |
| [specialSchema](variables/specialSchema.md) | The front matter of one special page. |

## Functions

| Function | Description |
| ------ | ------ |
| [parsePageData](functions/parsePageData.md) | Validates one content file's front matter. |
