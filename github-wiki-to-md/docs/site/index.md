[@wikinder/github-wiki](../index.md) / site

# site

data/site.json as the wiki-to-GFM CLI reads it: only the language keys, checked so a wrong value fails
the build instead of producing a wrong site. The site validates the whole file on its own.

## Functions

| Function | Description |
| ------ | ------ |
| [readSite](functions/readSite.md) | Reads and validates data/site.json. |
