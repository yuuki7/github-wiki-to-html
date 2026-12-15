[@wikinder/github-wiki](../index.md) / format

# format

The interchange format's vocabulary: language codes and page slugs, as the
writer and every reader must spell them. Separate from the package root so a
reader does not load the git and filesystem side.

## Type Aliases

| Type Alias | Description |
| ------ | ------ |
| [WikiSpecialPage](type-aliases/WikiSpecialPage.md) | One of the special page names. |

## Variables

| Variable | Description |
| ------ | ------ |
| [SPECIAL\_PAGES](variables/SPECIAL_PAGES.md) | The special page names, as GitHub Wiki spells them. |

## Functions

| Function | Description |
| ------ | ------ |
| [getSlug](functions/getSlug.md) | A title's slug, gollum's way: spaces to hyphens, the rest untouched. |
| [getTitle](functions/getTitle.md) | A slug's title: hyphens read as spaces, lossy by design. |
| [isSafeSlug](functions/isSafeSlug.md) | Whether a slug is usable as one path segment. |
| [isSpecial](functions/isSpecial.md) | Whether a slug names one of the platform's special pages. |
