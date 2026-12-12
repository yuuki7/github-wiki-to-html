[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/routes](../index.md) / verifyNoLanguageCollisions

# Function: verifyNoLanguageCollisions()

> **verifyNoLanguageCollisions**(`originals`, `meta`, `languages`): `void`

Defined in: github-wiki-to-md/lib/wiki/routes.ts:56

Refuses a page or alias slug that names a language this build emits: the first path segment would be ambiguous.

## Parameters

### originals

`ReadonlyMap`\<`string`, [`OriginalPage`](../../pages/interfaces/OriginalPage.md)\>

### meta

`ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/interfaces/MetaRow.md)\>

### languages

readonly `string`[]

## Returns

`void`
