[@wikinder/github-wiki](../index.md) / schema

# schema

The front matter of one content file, as the GFM export writes it, by page kind. The one source of
truth for the shapes: the site's types are inferred from it, so a field cannot exist here and be
forgotten there.

## Type Aliases

| Type Alias | Description |
| ------ | ------ |
| [ArticleData](type-aliases/ArticleData.md) | One article's front matter, as parsed. |
| [PageData](type-aliases/PageData.md) | One content file's front matter, by page kind. |

## Functions

| Function | Description |
| ------ | ------ |
| [parsePageData](functions/parsePageData.md) | Validates one content file's front matter. |
