[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/outputs](../index.md) / OutputHost

# Interface: OutputHost

Defined in: github-wiki-to-md/lib/wiki/outputs.ts:13

What rendering a page needs from the wiki, and nothing more.

## Properties

### siteLanguage

> **siteLanguage**: `string` \| `null`

Defined in: github-wiki-to-md/lib/wiki/outputs.ts:19

***

### supportedLanguages

> **supportedLanguages**: readonly `string`[]

Defined in: github-wiki-to-md/lib/wiki/outputs.ts:17

***

### unlistedPages

> **unlistedPages**: `ReadonlySet`\<`string`\>

Defined in: github-wiki-to-md/lib/wiki/outputs.ts:18

## Methods

### commitBoundsFor()

> **commitBoundsFor**(`page`): [`CommitBounds`](../../../history/interfaces/CommitBounds.md)

Defined in: github-wiki-to-md/lib/wiki/outputs.ts:16

#### Parameters

##### page

`string`

#### Returns

[`CommitBounds`](../../../history/interfaces/CommitBounds.md)

***

### linkIndex()

> **linkIndex**(): [`LinkIndex`](../../../tags/interfaces/LinkIndex.md)

Defined in: github-wiki-to-md/lib/wiki/outputs.ts:15

#### Returns

[`LinkIndex`](../../../tags/interfaces/LinkIndex.md)

***

### textFor()

> **textFor**(`name`): `string`

Defined in: github-wiki-to-md/lib/wiki/outputs.ts:14

#### Parameters

##### name

`string`

#### Returns

`string`
