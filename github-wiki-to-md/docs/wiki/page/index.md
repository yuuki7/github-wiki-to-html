[@wikinder/github-wiki](../../index.md) / wiki/page

# wiki/page

One page of the wiki as a reader sees it: its identity, its raw source, and
its Markdown with front matter. A page is read on its own -- no whole-wiki
pass stands behind it -- so the reading costs what the page costs.

## Classes

| Class | Description |
| ------ | ------ |
| [Page](classes/Page.md) | One page: its slug, file name, language, and what it holds. |

## Interfaces

| Interface | Description |
| ------ | ------ |
| [PageHost](interfaces/PageHost.md) | What a page reads from the wiki it belongs to. |

## Functions

| Function | Description |
| ------ | ------ |
| [readPage](functions/readPage.md) | One page, by slug, or undefined when the wiki has no such page. |
| [readPages](functions/readPages.md) | The wiki's pages: the generated originals, and the special pages. |
