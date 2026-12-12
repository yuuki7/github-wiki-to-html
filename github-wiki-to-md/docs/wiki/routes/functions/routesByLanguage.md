[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/routes](../index.md) / routesByLanguage

# Function: routesByLanguage()

> **routesByLanguage**(`languages`, `versions`, `meta`, `supportedLanguages`): `Map`\<`string`, [`LinkRoutes`](../../../tags/type-aliases/LinkRoutes.md)\>

Defined in: github-wiki-to-md/lib/wiki/routes.ts:123

For every emitted language, the routes its pages link with: slug -> the URL
prefix a link to that slug must use from a page in this language. Redirect
slugs route to their own language's directory.

## Parameters

### languages

readonly `string`[]

### versions

`ReadonlyMap`\<`string`, `ReadonlyMap`\<`string`, `boolean`\>\>

### meta

`ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/interfaces/MetaRow.md)\>

### supportedLanguages

readonly `string`[]

## Returns

`Map`\<`string`, [`LinkRoutes`](../../../tags/type-aliases/LinkRoutes.md)\>
