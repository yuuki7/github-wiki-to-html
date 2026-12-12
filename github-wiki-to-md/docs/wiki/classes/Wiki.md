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

| Property | Modifier | Type | Description | Defined in |
| ------ | ------ | ------ | ------ | ------ |
| <a id="history"></a> `history` | `readonly` | [`History`](../../history/classes/History.md) | - | github-wiki-to-md/lib/wiki/index.ts:38 |
| <a id="ignoremeta"></a> `ignoreMeta` | `readonly` | `boolean` | - | github-wiki-to-md/lib/wiki/index.ts:43 |
| <a id="metapath"></a> `metaPath` | `readonly` | `string` | - | github-wiki-to-md/lib/wiki/index.ts:50 |
| <a id="prevhead"></a> `prevHead` | `readonly` | `string` \| `null` | - | github-wiki-to-md/lib/wiki/index.ts:44 |
| <a id="sitelanguage"></a> `siteLanguage` | `readonly` | `string` \| `null` | The site's default language. | github-wiki-to-md/lib/wiki/index.ts:46 |
| <a id="supportedlanguages"></a> `supportedLanguages` | `readonly` | readonly `string`[] | The languages the site declares. | github-wiki-to-md/lib/wiki/index.ts:48 |
| <a id="translationsdir"></a> `translationsDir` | `readonly` | `string` \| `null` | - | github-wiki-to-md/lib/wiki/index.ts:49 |
| <a id="ungeneratedpages"></a> `ungeneratedPages` | `readonly` | `ReadonlySet`\<`string`\> | Pages never emitted as articles. | github-wiki-to-md/lib/wiki/index.ts:40 |
| <a id="unlistedpages"></a> `unlistedPages` | `readonly` | `ReadonlySet`\<`string`\> | Pages kept out of the home list. | github-wiki-to-md/lib/wiki/index.ts:42 |

## Accessors

### head

#### Get Signature

```ts
get head(): string;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:102

The wiki's HEAD commit id.

##### Returns

`string`

## Methods

### build()

```ts
build(targetDir): void;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:138

Writes every output, then removes stale ones, then META.md.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `targetDir` | `string` |

#### Returns

`void`

***

### changedPaths()

```ts
changedPaths(fromRef): string[] | null;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:122

Paths changed since a ref.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `fromRef` | `string` \| `null` |

#### Returns

`string`[] \| `null`

#### Implementation of

[`MetaHost`](../../meta/host/interfaces/MetaHost.md).[`changedPaths`](../../meta/host/interfaces/MetaHost.md#changedpaths)

***

### commitBoundsFor()

```ts
commitBoundsFor(page): CommitBounds;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:112

The commits touching a page.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `page` | `string` |

#### Returns

[`CommitBounds`](../../history/support/interfaces/CommitBounds.md)

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`commitBoundsFor`](../output-host/interfaces/OutputHost.md#commitboundsfor)

***

### computeOutputs()

```ts
computeOutputs(): Map<string, string>;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:144

Every output the build would produce. Pure: nothing is written.

#### Returns

`Map`\<`string`, `string`\>

***

### linkIndex()

```ts
linkIndex(): LinkIndex;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:127

The wiki's link index, built once.

#### Returns

[`LinkIndex`](../../tags/names/interfaces/LinkIndex.md)

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`linkIndex`](../output-host/interfaces/OutputHost.md#linkindex)

***

### renameHistoryFor()

```ts
renameHistoryFor(page): string[];
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:107

The names a page was renamed from.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `page` | `string` |

#### Returns

`string`[]

#### Implementation of

[`MetaHost`](../../meta/host/interfaces/MetaHost.md).[`renameHistoryFor`](../../meta/host/interfaces/MetaHost.md#renamehistoryfor)

***

### textFor()

```ts
textFor(name): string;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:117

A page's text.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`string`

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`textFor`](../output-host/interfaces/OutputHost.md#textfor)

***

### open()

```ts
static open(repoPath, options?): Promise<Wiki>;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:72

Opens a wiki repository, validating the language options once.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `repoPath` | `string` |
| `options?` | [`WikiOptions`](../interfaces/WikiOptions.md) |

#### Returns

`Promise`\<`Wiki`\>
