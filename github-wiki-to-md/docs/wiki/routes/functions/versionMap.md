[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/routes](../index.md) / versionMap

# Function: versionMap()

> **versionMap**(`originals`, `translations`): [`VersionMap`](../type-aliases/VersionMap.md)

Defined in: github-wiki-to-md/lib/wiki/routes.ts:23

Which languages each page exists in.

## Parameters

### originals

`ReadonlyMap`\<`string`, [`OriginalPage`](../../pages/interfaces/OriginalPage.md)\>

The original pages.

### translations

readonly [`TranslationRecord`](../../translations/interfaces/TranslationRecord.md)[]

The translations.

## Returns

[`VersionMap`](../type-aliases/VersionMap.md)

Slug to language to "is a translation".
