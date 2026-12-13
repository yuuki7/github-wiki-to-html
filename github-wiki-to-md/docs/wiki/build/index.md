[@wikinder/github-wiki](../../index.md) / wiki/build

# wiki/build

The build's orchestration: pages, translations, routes, and every output
kind, from one resolved view of the wiki.

## Interfaces

| Interface | Description |
| ------ | ------ |
| [BuildHost](interfaces/BuildHost.md) | What the build reads from the wiki, and the settings it runs with. |
| [ResolvedWiki](interfaces/ResolvedWiki.md) | What one build resolves before it renders anything: pages, metadata, languages and link routes. |

## Functions

| Function | Description |
| ------ | ------ |
| [renderMarkdown](functions/renderMarkdown.md) | Every output of a prepared wiki. |
| [resolveWiki](functions/resolveWiki.md) | Resolves the wiki once: pages, META.md, languages and routes. |
