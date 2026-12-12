[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/routes](../index.md) / verifyTranslationCompleteness

# Function: verifyTranslationCompleteness()

> **verifyTranslationCompleteness**(`versions`, `translations`, `supportedLanguages`, `siteLanguage`, `rootNames`): `void`

Defined in: github-wiki-to-md/lib/wiki/routes.ts:79

The declared language set is a complete matrix: every article, and every
existing special page, exists in every language in it. All missing
versions fail the build at once; with no set declared, nothing is required.

## Parameters

### versions

`ReadonlyMap`\<`string`, `ReadonlyMap`\<`string`, `boolean`\>\>

### translations

readonly [`TranslationRecord`](../../translations/interfaces/TranslationRecord.md)[]

### supportedLanguages

readonly `string`[]

### siteLanguage

`string` \| `null`

### rootNames

`ReadonlySet`\<`string`\>

## Returns

`void`
