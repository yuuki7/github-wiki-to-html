[@wikinder/github-wiki](../../index.md) / wiki/pages

# wiki/pages

Reading the wiki's pages: root entries, the generated page list, the
link index, the originals and their languages.

## Interfaces

| Interface | Description |
| ------ | ------ |
| [LanguageSettings](interfaces/LanguageSettings.md) | The language fallbacks a caller may supply: a detector, and a default. |
| [OriginalPage](interfaces/OriginalPage.md) | One original page: its file name in the wiki, and its own language. |

## Functions

| Function | Description |
| ------ | ------ |
| [basenameSlug](functions/basenameSlug.md) | A file name's slug. |
| [collectPages](functions/collectPages.md) | The pages this build generates. |
| [getRootEntries](functions/getRootEntries.md) | Root entries that may be pages or assets. |
| [isImageAsset](functions/isImageAsset.md) | Whether a root file name is an image asset. |
| [linkIndexOf](functions/linkIndexOf.md) | The wiki's link index. |
| [originalRecords](functions/originalRecords.md) | The original pages of this build. |
| [pageLanguage](functions/pageLanguage.md) | The effective language of a page. |
