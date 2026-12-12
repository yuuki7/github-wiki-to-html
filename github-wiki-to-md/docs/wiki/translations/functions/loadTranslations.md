[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/translations](../index.md) / loadTranslations

# Function: loadTranslations()

> **loadTranslations**(`translationsDir`, `supportedLanguages`, `siteLanguage`, `originals`): [`TranslationRecord`](../interfaces/TranslationRecord.md)[]

Defined in: github-wiki-to-md/lib/wiki/translations.ts:31

/**
 * Reads the translation files supplied as data.
 *

## Parameters

### translationsDir

`string` \| `null`

The directory, one subdirectory per language.
 *

### supportedLanguages

readonly `string`[]

The site's declared languages.
 *

### siteLanguage

`string` \| `null`

The site's language, which may not restate specials.
 *

### originals

`ReadonlyMap`\<`string`, [`OriginalPage`](../../pages/interfaces/OriginalPage.md)\>

The original pages, by slug.
 *

## Returns

[`TranslationRecord`](../interfaces/TranslationRecord.md)[]

The records, or none when no directory was given.
