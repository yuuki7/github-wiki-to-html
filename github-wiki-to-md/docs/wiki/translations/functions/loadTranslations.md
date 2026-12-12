[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/translations](../index.md) / loadTranslations

# Function: loadTranslations()

> **loadTranslations**(`translationsDir`, `supportedLanguages`, `siteLanguage`, `originals`): [`TranslationRecord`](../interfaces/TranslationRecord.md)[]

Defined in: github-wiki-to-md/lib/wiki/translations.ts:23

Reads the translation files supplied as data: one directory per language,
one Markdown file per page, named by the original's slug (`Home` and
`_Footer` name the special pages). A file that cannot belong is refused,
not dropped: a silent hole would make the dataset look complete.

## Parameters

### translationsDir

`string` \| `null`

### supportedLanguages

readonly `string`[]

### siteLanguage

`string` \| `null`

### originals

`ReadonlyMap`\<`string`, [`OriginalPage`](../../pages/interfaces/OriginalPage.md)\>

## Returns

[`TranslationRecord`](../interfaces/TranslationRecord.md)[]
