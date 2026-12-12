[@wikinder/github-wiki](../index.md) / slugs

# slugs

Page titles and slugs, the way gollum's page files do it: trimmed, spaces become hyphens,
everything else passes through. The transform is lossy by design -- a literal hyphen is
indistinguishable from a mapped space -- so titleForSlug turns every hyphen back into a space and
no round trip is assumed.

## Functions

| Function | Description |
| ------ | ------ |
| [isSafeSlug](functions/isSafeSlug.md) | Whether a slug is usable as one path segment. |
| [slugForTitle](functions/slugForTitle.md) | A title's slug, gollum's way: spaces to hyphens, the rest untouched. |
| [titleForSlug](functions/titleForSlug.md) | A slug's title: hyphens read as spaces, lossy by design. |
