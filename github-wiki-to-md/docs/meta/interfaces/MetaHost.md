[**@wikinder/github-wiki**](../../index.md)

***

[@wikinder/github-wiki](../../index.md) / [meta](../index.md) / MetaHost

# Interface: MetaHost

Defined in: github-wiki-to-md/lib/meta.ts:23

What the sync needs from the wiki: history queries, page text and build settings.

## Properties

### supportedLanguages

> **supportedLanguages**: readonly `string`[]

Defined in: github-wiki-to-md/lib/meta.ts:27

***

### ungeneratedPages

> **ungeneratedPages**: `ReadonlySet`\<`string`\>

Defined in: github-wiki-to-md/lib/meta.ts:28

## Methods

### changedPaths()

> **changedPaths**(`fromRef`): `string`[] \| `null`

Defined in: github-wiki-to-md/lib/meta.ts:29

#### Parameters

##### fromRef

`string` \| `null`

#### Returns

`string`[] \| `null`

***

### commitBoundsFor()

> **commitBoundsFor**(`path`): [`CommitBounds`](../../history/interfaces/CommitBounds.md)

Defined in: github-wiki-to-md/lib/meta.ts:25

#### Parameters

##### path

`string`

#### Returns

[`CommitBounds`](../../history/interfaces/CommitBounds.md)

***

### renameHistoryFor()

> **renameHistoryFor**(`path`): `string`[]

Defined in: github-wiki-to-md/lib/meta.ts:24

#### Parameters

##### path

`string`

#### Returns

`string`[]

***

### textFor()

> **textFor**(`name`): `string`

Defined in: github-wiki-to-md/lib/meta.ts:26

#### Parameters

##### name

`string`

#### Returns

`string`
