[**@wikinder/github-wiki**](../../index.md)

***

[@wikinder/github-wiki](../../index.md) / [wiki](../index.md) / Wiki

# Class: Wiki

Defined in: github-wiki-to-md/lib/wiki/index.ts:37

A GitHub Wiki repository, read for a Markdown export: a wiki repository in,
a Markdown tree with front matter out. The export writes articles,
translations, special pages, redirects and image assets, and rewrites the
wiki's META.md as a side effect.

## Implements

- [`MetaHost`](../../meta/host/interfaces/MetaHost.md)
- [`OutputHost`](../output-host/interfaces/OutputHost.md)

## Properties

### history

> `readonly` **history**: [`History`](../../history/classes/History.md)

Defined in: github-wiki-to-md/lib/wiki/index.ts:38

***

### ignoreMeta

> `readonly` **ignoreMeta**: `boolean`

Defined in: github-wiki-to-md/lib/wiki/index.ts:43

***

### metaPath

> `readonly` **metaPath**: `string`

Defined in: github-wiki-to-md/lib/wiki/index.ts:50

***

### prevHead

> `readonly` **prevHead**: `string` \| `null`

Defined in: github-wiki-to-md/lib/wiki/index.ts:44

***

### siteLanguage

> `readonly` **siteLanguage**: `string` \| `null`

Defined in: github-wiki-to-md/lib/wiki/index.ts:46

The site's default language.

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`siteLanguage`](../output-host/interfaces/OutputHost.md#sitelanguage)

***

### supportedLanguages

> `readonly` **supportedLanguages**: readonly `string`[]

Defined in: github-wiki-to-md/lib/wiki/index.ts:48

The languages the site declares.

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`supportedLanguages`](../output-host/interfaces/OutputHost.md#supportedlanguages)

***

### translationsDir

> `readonly` **translationsDir**: `string` \| `null`

Defined in: github-wiki-to-md/lib/wiki/index.ts:49

***

### ungeneratedPages

> `readonly` **ungeneratedPages**: `ReadonlySet`\<`string`\>

Defined in: github-wiki-to-md/lib/wiki/index.ts:40

Pages never emitted as articles.

#### Implementation of

[`MetaHost`](../../meta/host/interfaces/MetaHost.md).[`ungeneratedPages`](../../meta/host/interfaces/MetaHost.md#ungeneratedpages)

***

### unlistedPages

> `readonly` **unlistedPages**: `ReadonlySet`\<`string`\>

Defined in: github-wiki-to-md/lib/wiki/index.ts:42

Pages kept out of the home list.

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`unlistedPages`](../output-host/interfaces/OutputHost.md#unlistedpages)

## Accessors

### head

#### Get Signature

> **get** **head**(): `string`

Defined in: github-wiki-to-md/lib/wiki/index.ts:102

The wiki's HEAD commit id.

##### Returns

`string`

## Methods

### build()

> **build**(`targetDir`): `void`

Defined in: github-wiki-to-md/lib/wiki/index.ts:138

Writes every output, then removes stale ones, then META.md.

#### Parameters

##### targetDir

`string`

#### Returns

`void`

***

### changedPaths()

> **changedPaths**(`fromRef`): `string`[] \| `null`

Defined in: github-wiki-to-md/lib/wiki/index.ts:122

Paths changed since a ref.

#### Parameters

##### fromRef

`string` \| `null`

#### Returns

`string`[] \| `null`

#### Implementation of

[`MetaHost`](../../meta/host/interfaces/MetaHost.md).[`changedPaths`](../../meta/host/interfaces/MetaHost.md#changedpaths)

***

### commitBoundsFor()

> **commitBoundsFor**(`page`): [`CommitBounds`](../../history/support/interfaces/CommitBounds.md)

Defined in: github-wiki-to-md/lib/wiki/index.ts:112

The commits touching a page.

#### Parameters

##### page

`string`

#### Returns

[`CommitBounds`](../../history/support/interfaces/CommitBounds.md)

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`commitBoundsFor`](../output-host/interfaces/OutputHost.md#commitboundsfor)

***

### computeOutputs()

> **computeOutputs**(): `Map`\<`string`, `string`\>

Defined in: github-wiki-to-md/lib/wiki/index.ts:144

Every output the build would produce. Pure: nothing is written.

#### Returns

`Map`\<`string`, `string`\>

***

### linkIndex()

> **linkIndex**(): [`LinkIndex`](../../tags/names/interfaces/LinkIndex.md)

Defined in: github-wiki-to-md/lib/wiki/index.ts:127

The wiki's link index, built once.

#### Returns

[`LinkIndex`](../../tags/names/interfaces/LinkIndex.md)

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`linkIndex`](../output-host/interfaces/OutputHost.md#linkindex)

***

### renameHistoryFor()

> **renameHistoryFor**(`page`): `string`[]

Defined in: github-wiki-to-md/lib/wiki/index.ts:107

The names a page was renamed from.

#### Parameters

##### page

`string`

#### Returns

`string`[]

#### Implementation of

[`MetaHost`](../../meta/host/interfaces/MetaHost.md).[`renameHistoryFor`](../../meta/host/interfaces/MetaHost.md#renamehistoryfor)

***

### textFor()

> **textFor**(`name`): `string`

Defined in: github-wiki-to-md/lib/wiki/index.ts:117

A page's text.

#### Parameters

##### name

`string`

#### Returns

`string`

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`textFor`](../output-host/interfaces/OutputHost.md#textfor)

***

### open()

> `static` **open**(`repoPath`, `options?`): `Promise`\<`Wiki`\>

Defined in: github-wiki-to-md/lib/wiki/index.ts:72

Opens a wiki repository, validating the language options once.

#### Parameters

##### repoPath

`string`

##### options?

[`WikiOptions`](../interfaces/WikiOptions.md) = `{}`

#### Returns

`Promise`\<`Wiki`\>
