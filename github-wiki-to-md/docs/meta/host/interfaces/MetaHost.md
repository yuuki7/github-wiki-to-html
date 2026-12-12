[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [meta/host](../index.md) / MetaHost

# Interface: MetaHost

Defined in: github-wiki-to-md/lib/meta/host.ts:9

What the sync needs from the wiki: history queries, page text and build settings.

## Extended by

- [`BuildHost`](../../../wiki/build/interfaces/BuildHost.md)

## Properties

### supportedLanguages

> **supportedLanguages**: readonly `string`[]

Defined in: github-wiki-to-md/lib/meta/host.ts:17

The languages the site declares.

***

### ungeneratedPages

> **ungeneratedPages**: `ReadonlySet`\<`string`\>

Defined in: github-wiki-to-md/lib/meta/host.ts:19

Pages never emitted as articles.

## Methods

### changedPaths()

> **changedPaths**(`fromRef`): `string`[] \| `null`

Defined in: github-wiki-to-md/lib/meta/host.ts:21

Paths changed since a ref.

#### Parameters

##### fromRef

`string` \| `null`

#### Returns

`string`[] \| `null`

***

### commitBoundsFor()

> **commitBoundsFor**(`path`): [`CommitBounds`](../../../history/support/interfaces/CommitBounds.md)

Defined in: github-wiki-to-md/lib/meta/host.ts:13

The commits touching a path.

#### Parameters

##### path

`string`

#### Returns

[`CommitBounds`](../../../history/support/interfaces/CommitBounds.md)

***

### renameHistoryFor()

> **renameHistoryFor**(`path`): `string`[]

Defined in: github-wiki-to-md/lib/meta/host.ts:11

The names a path was renamed from.

#### Parameters

##### path

`string`

#### Returns

`string`[]

***

### textFor()

> **textFor**(`name`): `string`

Defined in: github-wiki-to-md/lib/meta/host.ts:15

A page's text.

#### Parameters

##### name

`string`

#### Returns

`string`
