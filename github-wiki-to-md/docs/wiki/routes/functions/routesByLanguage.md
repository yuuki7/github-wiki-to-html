[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/routes](../index.md) / routesByLanguage

# Function: routesByLanguage()

> **routesByLanguage**(`languages`, `versions`, `meta`, `supportedLanguages`): `Map`\<`string`, [`LinkRoutes`](../../../tags/names/type-aliases/LinkRoutes.md)\>

Defined in: github-wiki-to-md/lib/wiki/routes.ts:150

/**
 * The link routes of every emitted language.
 *

## Parameters

### languages

readonly `string`[]

The languages emitted.
 *

### versions

`ReadonlyMap`\<`string`, `ReadonlyMap`\<`string`, `boolean`\>\>

The version map.
 *

### meta

`ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\>

The META rows.
 *

### supportedLanguages

readonly `string`[]

The declared languages.
 *

## Returns

`Map`\<`string`, [`LinkRoutes`](../../../tags/names/type-aliases/LinkRoutes.md)\>

Language to slug to the URL prefix its links use.
