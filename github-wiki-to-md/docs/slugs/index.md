[**@wikinder/github-wiki**](../index.md)

***

[@wikinder/github-wiki](../index.md) / slugs

# slugs

Page titles and slugs, the way gollum's page files do it: trimmed, spaces become hyphens,
everything else passes through. The transform is lossy by design -- a literal hyphen is
indistinguishable from a mapped space -- so titleForSlug turns every hyphen back into a space and
no round trip is assumed.

## Functions

- [isSafeSlug](functions/isSafeSlug.md)
- [slugForTitle](functions/slugForTitle.md)
- [titleForSlug](functions/titleForSlug.md)
