[@wikinder/github-wiki](../../index.md) / markdown/resolver

# markdown/resolver

One wikilink, resolved: its target canonicalized to the wiki's spelling
and routed to the rendered language.

## Classes

| Class | Description |
| ------ | ------ |
| [LinkResolver](classes/LinkResolver.md) | Resolves wikilinks against the wiki's name index and the rendered language's routes, either of which may be absent (no canonicalization, no language prefix). Carried as one object instead of threading the pair through every step. |
