[@wikinder/github-wiki](../../index.md) / wiki/translations

# wiki/translations

The translations directory: one record per file, refused when it cannot
belong (unknown language, no original, the original's own language). A
translation is GFM, translated from the converted page, never wiki dialect.

## Interfaces

| Interface | Description |
| ------ | ------ |
| [TranslationRecord](interfaces/TranslationRecord.md) | One translation file: the original's slug, its language, its optional title, its body, and whether it restates a special page. |

## Functions

| Function | Description |
| ------ | ------ |
| [loadTranslations](functions/loadTranslations.md) | Reads the translation files supplied as data. |
