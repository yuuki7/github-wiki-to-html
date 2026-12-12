[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/pages](../index.md) / originalRecords

# Function: originalRecords()

> **originalRecords**(`history`, `pages`, `meta`, `supportedLanguages`): `Map`\<`string`, [`OriginalPage`](../interfaces/OriginalPage.md)\>

Defined in: github-wiki-to-md/lib/wiki/pages.ts:109

The original pages of this build.

## Parameters

### history

[`History`](../../../history/classes/History.md)

The repository.

### pages

readonly `string`[]

The generated page file names.

### meta

`ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\>

The META rows.

### supportedLanguages

readonly `string`[]

The site's declared languages.

## Returns

`Map`\<`string`, [`OriginalPage`](../interfaces/OriginalPage.md)\>

The originals by slug, each with its language.
