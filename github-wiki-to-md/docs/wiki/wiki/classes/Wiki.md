[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/wiki](../index.md) / Wiki

# Class: Wiki

Defined in: github-wiki-to-md/lib/wiki/wiki.ts:54

A GitHub Wiki repository, read for a Markdown export: a wiki repository in,
a Markdown tree with front matter out. The export writes articles,
translations, special pages, redirects and image assets, and rewrites the
wiki's META.md as a side effect.

## Implements

- [`MetaHost`](../../../meta/interfaces/MetaHost.md)
- [`OutputHost`](../../outputs/interfaces/OutputHost.md)

## Properties

### siteLanguage

> `readonly` **siteLanguage**: `string` \| `null`

Defined in: github-wiki-to-md/lib/wiki/wiki.ts:60

#### Implementation of

[`OutputHost`](../../outputs/interfaces/OutputHost.md).[`siteLanguage`](../../outputs/interfaces/OutputHost.md#sitelanguage)

***

### supportedLanguages

> `readonly` **supportedLanguages**: readonly `string`[]

Defined in: github-wiki-to-md/lib/wiki/wiki.ts:61

#### Implementation of

[`OutputHost`](../../outputs/interfaces/OutputHost.md).[`supportedLanguages`](../../outputs/interfaces/OutputHost.md#supportedlanguages)

***

### ungeneratedPages

> `readonly` **ungeneratedPages**: `ReadonlySet`\<`string`\>

Defined in: github-wiki-to-md/lib/wiki/wiki.ts:56

#### Implementation of

[`MetaHost`](../../../meta/interfaces/MetaHost.md).[`ungeneratedPages`](../../../meta/interfaces/MetaHost.md#ungeneratedpages)

***

### unlistedPages

> `readonly` **unlistedPages**: `ReadonlySet`\<`string`\>

Defined in: github-wiki-to-md/lib/wiki/wiki.ts:57

#### Implementation of

[`OutputHost`](../../outputs/interfaces/OutputHost.md).[`unlistedPages`](../../outputs/interfaces/OutputHost.md#unlistedpages)

## Accessors

### head

#### Get Signature

> **get** **head**(): `string`

Defined in: github-wiki-to-md/lib/wiki/wiki.ts:116

The wiki's HEAD commit id.

##### Returns

`string`

## Methods

### build()

> **build**(`targetDir`): `void`

Defined in: github-wiki-to-md/lib/wiki/wiki.ts:147

Builds the whole tree: outputs are computed in memory first, then written via
temp files renamed into place, so a crash mixes old and new files but never
tears one. Stale generated files are removed, and META.md is written back last.

#### Parameters

##### targetDir

`string`

#### Returns

`void`

***

### changedPaths()

> **changedPaths**(`fromRef`): `string`[] \| `null`

Defined in: github-wiki-to-md/lib/wiki/wiki.ts:132

#### Parameters

##### fromRef

`string` \| `null`

#### Returns

`string`[] \| `null`

#### Implementation of

[`MetaHost`](../../../meta/interfaces/MetaHost.md).[`changedPaths`](../../../meta/interfaces/MetaHost.md#changedpaths)

***

### commitBoundsFor()

> **commitBoundsFor**(`page`): [`CommitBounds`](../../../history/interfaces/CommitBounds.md)

Defined in: github-wiki-to-md/lib/wiki/wiki.ts:124

#### Parameters

##### page

`string`

#### Returns

[`CommitBounds`](../../../history/interfaces/CommitBounds.md)

#### Implementation of

[`OutputHost`](../../outputs/interfaces/OutputHost.md).[`commitBoundsFor`](../../outputs/interfaces/OutputHost.md#commitboundsfor)

***

### computeOutputs()

> **computeOutputs**(): `Map`\<`string`, `string`\>

Defined in: github-wiki-to-md/lib/wiki/wiki.ts:171

Every output the build would produce, as target-relative path to content. Pure: nothing is written.

#### Returns

`Map`\<`string`, `string`\>

***

### linkIndex()

> **linkIndex**(): [`LinkIndex`](../../../tags/interfaces/LinkIndex.md)

Defined in: github-wiki-to-md/lib/wiki/wiki.ts:137

The wiki's link index, built once.

#### Returns

[`LinkIndex`](../../../tags/interfaces/LinkIndex.md)

#### Implementation of

[`OutputHost`](../../outputs/interfaces/OutputHost.md).[`linkIndex`](../../outputs/interfaces/OutputHost.md#linkindex)

***

### renameHistoryFor()

> **renameHistoryFor**(`page`): `string`[]

Defined in: github-wiki-to-md/lib/wiki/wiki.ts:120

#### Parameters

##### page

`string`

#### Returns

`string`[]

#### Implementation of

[`MetaHost`](../../../meta/interfaces/MetaHost.md).[`renameHistoryFor`](../../../meta/interfaces/MetaHost.md#renamehistoryfor)

***

### textFor()

> **textFor**(`name`): `string`

Defined in: github-wiki-to-md/lib/wiki/wiki.ts:128

#### Parameters

##### name

`string`

#### Returns

`string`

#### Implementation of

[`OutputHost`](../../outputs/interfaces/OutputHost.md).[`textFor`](../../outputs/interfaces/OutputHost.md#textfor)

***

### open()

> `static` **open**(`repoPath`, `options?`): `Promise`\<`Wiki`\>

Defined in: github-wiki-to-md/lib/wiki/wiki.ts:86

Opens a wiki repository, validating the language options once.

#### Parameters

##### repoPath

`string`

##### options?

[`WikiOptions`](../interfaces/WikiOptions.md) = `{}`

#### Returns

`Promise`\<`Wiki`\>
