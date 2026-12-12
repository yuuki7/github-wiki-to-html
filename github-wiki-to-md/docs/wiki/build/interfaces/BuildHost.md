[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/build](../index.md) / BuildHost

# Interface: BuildHost

Defined in: github-wiki-to-md/lib/wiki/build.ts:37

What the build reads from the wiki, and the settings it runs with.

## Extends

- [`MetaHost`](../../../meta/host/interfaces/MetaHost.md)
- [`OutputHost`](../../output-host/interfaces/OutputHost.md)

## Properties

### history

> `readonly` **history**: [`History`](../../../history/classes/History.md)

Defined in: github-wiki-to-md/lib/wiki/build.ts:38

***

### ignoreMeta

> `readonly` **ignoreMeta**: `boolean`

Defined in: github-wiki-to-md/lib/wiki/build.ts:40

***

### metaPath

> `readonly` **metaPath**: `string`

Defined in: github-wiki-to-md/lib/wiki/build.ts:39

***

### prevHead

> `readonly` **prevHead**: `string` \| `null`

Defined in: github-wiki-to-md/lib/wiki/build.ts:41

***

### siteLanguage

> **siteLanguage**: `string` \| `null`

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:22

The site's default language.

#### Inherited from

[`OutputHost`](../../output-host/interfaces/OutputHost.md).[`siteLanguage`](../../output-host/interfaces/OutputHost.md#sitelanguage)

***

### supportedLanguages

> **supportedLanguages**: readonly `string`[]

Defined in: github-wiki-to-md/lib/meta/host.ts:17

The languages the site declares.

#### Inherited from

[`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`supportedLanguages`](../../../meta/host/interfaces/MetaHost.md#supportedlanguages)

***

### translationsDir

> `readonly` **translationsDir**: `string` \| `null`

Defined in: github-wiki-to-md/lib/wiki/build.ts:42

***

### ungeneratedPages

> **ungeneratedPages**: `ReadonlySet`\<`string`\>

Defined in: github-wiki-to-md/lib/meta/host.ts:19

Pages never emitted as articles.

#### Inherited from

[`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`ungeneratedPages`](../../../meta/host/interfaces/MetaHost.md#ungeneratedpages)

***

### unlistedPages

> **unlistedPages**: `ReadonlySet`\<`string`\>

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:20

Pages kept out of the home list.

#### Inherited from

[`OutputHost`](../../output-host/interfaces/OutputHost.md).[`unlistedPages`](../../output-host/interfaces/OutputHost.md#unlistedpages)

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

#### Inherited from

[`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`changedPaths`](../../../meta/host/interfaces/MetaHost.md#changedpaths)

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

#### Inherited from

[`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`commitBoundsFor`](../../../meta/host/interfaces/MetaHost.md#commitboundsfor)

***

### linkIndex()

> **linkIndex**(): [`LinkIndex`](../../../tags/names/interfaces/LinkIndex.md)

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:14

The wiki's link index.

#### Returns

[`LinkIndex`](../../../tags/names/interfaces/LinkIndex.md)

#### Inherited from

[`OutputHost`](../../output-host/interfaces/OutputHost.md).[`linkIndex`](../../output-host/interfaces/OutputHost.md#linkindex)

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

#### Inherited from

[`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`renameHistoryFor`](../../../meta/host/interfaces/MetaHost.md#renamehistoryfor)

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

#### Inherited from

[`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`textFor`](../../../meta/host/interfaces/MetaHost.md#textfor)
