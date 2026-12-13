[@wikinder/github-wiki](../../index.md) / [wiki](../index.md) / Wiki

# Class: Wiki

Defined in: github-wiki-to-md/lib/wiki/index.ts:37

The Wikinder GitHub Wiki: its repository, pages, history and metadata, with
the Markdown export as one capability. The export writes articles, special
pages, redirects and image assets, and rewrites the wiki's META.md as a side
effect. Translations are not its business: the site composes them.

## Implements

- [`MetaHost`](../../meta/host/interfaces/MetaHost.md)
- [`OutputHost`](../output-host/interfaces/OutputHost.md)

## Properties

| Property | Modifier | Type | Description | Defined in |
| ------ | ------ | ------ | ------ | ------ |
| <a id="history"></a> `history` | `readonly` | [`History`](../../git/classes/History.md) | - | github-wiki-to-md/lib/wiki/index.ts:38 |
| <a id="ignoremeta"></a> `ignoreMeta` | `readonly` | `boolean` | Whether the committed META.md is disregarded. | github-wiki-to-md/lib/wiki/index.ts:47 |
| <a id="metapath"></a> `metaPath` | `readonly` | `string` | The wiki's META.md, read and written by the build. | github-wiki-to-md/lib/wiki/index.ts:59 |
| <a id="prevhead"></a> `prevHead` | `readonly` | `string` \| `null` | The wiki HEAD of the previous build, for an incremental META sync. | github-wiki-to-md/lib/wiki/index.ts:50 |
| <a id="sitelanguage"></a> `siteLanguage` | `readonly` | `string` \| `null` | The site's default language. | github-wiki-to-md/lib/wiki/index.ts:53 |
| <a id="supportedlanguages"></a> `supportedLanguages` | `readonly` | readonly `string`[] | The languages the site declares. | github-wiki-to-md/lib/wiki/index.ts:56 |
| <a id="ungeneratedpages"></a> `ungeneratedPages` | `readonly` | `ReadonlySet`\<`string`\> | Pages never emitted as articles. | github-wiki-to-md/lib/wiki/index.ts:41 |
| <a id="unlistedpages"></a> `unlistedPages` | `readonly` | `ReadonlySet`\<`string`\> | Pages kept out of the home list. | github-wiki-to-md/lib/wiki/index.ts:44 |

## Accessors

### head

#### Get Signature

```ts
get head(): string;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:126

The wiki's HEAD commit id.

##### Returns

`string`

## Methods

### changedPaths()

```ts
changedPaths(fromRef): string[] | null;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:146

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

Defined in: github-wiki-to-md/lib/wiki/index.ts:136

The commits touching a page.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `page` | `string` |

#### Returns

[`CommitBounds`](../../git/support/interfaces/CommitBounds.md)

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`commitBoundsFor`](../output-host/interfaces/OutputHost.md#commitboundsfor)

***

### computeOutputs()

```ts
computeOutputs(): Map<string, string>;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:180

Every output the build would produce. Pure: nothing is written.

#### Returns

`Map`\<`string`, `string`\>

***

### exportMarkdown()

```ts
exportMarkdown(targetDir): void;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:174

Exports the wiki as a Markdown tree: writes every output, removes stale ones, then META.md.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `targetDir` | `string` |

#### Returns

`void`

***

### getPage()

```ts
getPage(slug): WikiPage | undefined;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:163

The page with this slug, if the wiki has it.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `slug` | `string` |

#### Returns

[`WikiPage`](../pages/interfaces/WikiPage.md) \| `undefined`

***

### getPages()

```ts
getPages(): WikiPage[];
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:158

The wiki's pages: the originals, and the special pages in the site's language.

#### Returns

[`WikiPage`](../pages/interfaces/WikiPage.md)[]

***

### linkIndex()

```ts
linkIndex(): LinkIndex;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:151

The wiki's link index, built once.

#### Returns

[`LinkIndex`](../../markdown/names/interfaces/LinkIndex.md)

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`linkIndex`](../output-host/interfaces/OutputHost.md#linkindex)

***

### renameHistoryFor()

```ts
renameHistoryFor(page): string[];
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:131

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

Defined in: github-wiki-to-md/lib/wiki/index.ts:141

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

Defined in: github-wiki-to-md/lib/wiki/index.ts:88

Opens a wiki repository, validating the language options once.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `repoPath` | `string` |
| `options?` | [`WikiOptions`](../interfaces/WikiOptions.md) |

#### Returns

`Promise`\<`Wiki`\>
