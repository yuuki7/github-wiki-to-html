[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/routes](../index.md) / verifyNoLanguageCollisions

# Function: verifyNoLanguageCollisions()

> **verifyNoLanguageCollisions**(`originals`, `meta`, `languages`): `void`

Defined in: github-wiki-to-md/lib/wiki/routes.ts:75

Refuses a page or alias slug that names an emitted language.

## Parameters

### originals

`ReadonlyMap`\<`string`, [`OriginalPage`](../../pages/interfaces/OriginalPage.md)\>

The original pages.

### meta

`ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\>

The META rows.

### languages

readonly `string`[]

The languages emitted.

## Returns

`void`
