[@wikinder/github-wiki](../index.md) / wiki

# wiki

The Wiki class: the build's settings, opening a repository, and the
orchestration that turns it into a Markdown tree.

## Classes

| Class | Description |
| ------ | ------ |
| [Wiki](classes/Wiki.md) | The Wikinder GitHub Wiki: its repository, pages, history and metadata, with the Markdown export as one capability. The export writes articles, special pages, redirects and image assets, and rewrites the wiki's META.md as a side effect. Translations are not its business: the site composes them. |

## Interfaces

| Interface | Description |
| ------ | ------ |
| [WikiOptions](interfaces/WikiOptions.md) | The build's settings. Every one is optional; the defaults are the site's own conventions. |
