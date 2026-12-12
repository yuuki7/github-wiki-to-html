[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/pages](../index.md) / pageLanguage

# Function: pageLanguage()

> **pageLanguage**(`history`, `page`, `meta`, `supportedLanguages`): `string`

Defined in: github-wiki-to-md/lib/wiki/pages.ts:62

The effective language of a page: the META row's when it names one, a
detection result otherwise, always normalized (Chinese gains its script
variant from the body), and English as the fallback.

## Parameters

### history

[`History`](../../../history/classes/History.md)

### page

`string`

### meta

`ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/interfaces/MetaRow.md)\>

### supportedLanguages

readonly `string`[]

## Returns

`string`
