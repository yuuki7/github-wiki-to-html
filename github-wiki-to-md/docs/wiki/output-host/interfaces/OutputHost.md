[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/output-host](../index.md) / OutputHost

# Interface: OutputHost

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:10

What rendering a page needs from the wiki, and nothing more.

## Extended by

- [`BuildHost`](../../build/interfaces/BuildHost.md)

## Properties

### siteLanguage

> **siteLanguage**: `string` \| `null`

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:22

The site's default language.

***

### supportedLanguages

> **supportedLanguages**: readonly `string`[]

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:18

The languages the site declares.

***

### unlistedPages

> **unlistedPages**: `ReadonlySet`\<`string`\>

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:20

Pages kept out of the home list.

## Methods

### commitBoundsFor()

> **commitBoundsFor**(`page`): [`CommitBounds`](../../../history/support/interfaces/CommitBounds.md)

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:16

The commits touching a page.

#### Parameters

##### page

`string`

#### Returns

[`CommitBounds`](../../../history/support/interfaces/CommitBounds.md)

***

### linkIndex()

> **linkIndex**(): [`LinkIndex`](../../../tags/names/interfaces/LinkIndex.md)

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:14

The wiki's link index.

#### Returns

[`LinkIndex`](../../../tags/names/interfaces/LinkIndex.md)

***

### textFor()

> **textFor**(`name`): `string`

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:12

A page's text.

#### Parameters

##### name

`string`

#### Returns

`string`
