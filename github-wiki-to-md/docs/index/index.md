[@wikinder/github-wiki](../index.md) / index

# index

The Wiki class: the Wikinder GitHub Wiki, opened from its repository, pages
read one at a time, the export composed on top.

## Classes

| Class | Description |
| ------ | ------ |
| [Wiki](classes/Wiki.md) | A GitHub Wiki repository: its pages, history and metadata, with the Markdown export as one capability. Reading a page reads that page; the export and the metadata sync are the operations that resolve the whole wiki. |
| [WikiError](classes/WikiError.md) | - |
| [WikiPage](classes/WikiPage.md) | One page: its slug, file name, language, and what it holds. |

## Interfaces

| Interface | Description |
| ------ | ------ |
| [WikiMetaRow](interfaces/WikiMetaRow.md) | One row of META.md: a page or old name, with author, dates, language and redirect target. |
| [WikiOptions](interfaces/WikiOptions.md) | The build's settings. Every one is optional; the defaults are the opt-in ones -- no metadata file, no site language, no detector -- and the export stands on those alone. |

## Type Aliases

| Type Alias | Description |
| ------ | ------ |
| [WikiLabel](type-aliases/WikiLabel.md) | A META.md label: whatever an editor wrote, opaque here. Only unlisted and unpublished mean anything downstream; every other value passes through untouched, and none of them is an error. |
| [WikiLanguageDetector](type-aliases/WikiLanguageDetector.md) | Names a text's language code: the detector the caller supplies. |
| [WikiOutputContent](type-aliases/WikiOutputContent.md) | One output: Markdown as text, or an asset as its bytes. |
