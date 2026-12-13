[@wikinder/github-wiki](../../index.md) / [wiki](../index.md) / Wiki

# Class: Wiki

Defined in: github-wiki-to-md/lib/wiki/index.ts:36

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
| <a id="history"></a> `history` | `readonly` | [`History`](../../git/classes/History.md) | - | github-wiki-to-md/lib/wiki/index.ts:37 |
| <a id="ignoremeta"></a> `ignoreMeta` | `readonly` | `boolean` | Whether the committed META.md is disregarded. | github-wiki-to-md/lib/wiki/index.ts:46 |
| <a id="metapath"></a> `metaPath` | `readonly` | `string` | The wiki's META.md, read and written by the build. | github-wiki-to-md/lib/wiki/index.ts:58 |
| <a id="prevhead"></a> `prevHead` | `readonly` | `string` \| `null` | The wiki HEAD of the previous build, for an incremental META sync. | github-wiki-to-md/lib/wiki/index.ts:49 |
| <a id="sitelanguage"></a> `siteLanguage` | `readonly` | `string` \| `null` | The site's default language. | github-wiki-to-md/lib/wiki/index.ts:52 |
| <a id="supportedlanguages"></a> `supportedLanguages` | `readonly` | readonly `string`[] | The languages the site declares. | github-wiki-to-md/lib/wiki/index.ts:55 |
| <a id="ungeneratedpages"></a> `ungeneratedPages` | `readonly` | `ReadonlySet`\<`string`\> | Pages never emitted as articles. | github-wiki-to-md/lib/wiki/index.ts:40 |
| <a id="unlistedpages"></a> `unlistedPages` | `readonly` | `ReadonlySet`\<`string`\> | Pages kept out of the home list. | github-wiki-to-md/lib/wiki/index.ts:43 |

## Accessors

### head

#### Get Signature

```ts
get head(): string;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:125

The wiki's HEAD commit id.

##### Returns

`string`

## Methods

### getChangedPaths()

```ts
getChangedPaths(fromRef): string[] | null;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:145

Paths changed since a ref.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `fromRef` | `string` \| `null` |

#### Returns

`string`[] \| `null`

#### Implementation of

[`MetaHost`](../../meta/host/interfaces/MetaHost.md).[`getChangedPaths`](../../meta/host/interfaces/MetaHost.md#getchangedpaths)

***

### getCommitBounds()

```ts
getCommitBounds(page): CommitBounds;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:135

The commits touching a page.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `page` | `string` |

#### Returns

[`CommitBounds`](../../git/support/interfaces/CommitBounds.md)

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`getCommitBounds`](../output-host/interfaces/OutputHost.md#getcommitbounds)

***

### getLinkIndex()

```ts
getLinkIndex(): LinkIndex;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:150

The wiki's link index, built once.

#### Returns

[`LinkIndex`](../../markdown/names/interfaces/LinkIndex.md)

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`getLinkIndex`](../output-host/interfaces/OutputHost.md#getlinkindex)

***

### getMeta()

```ts
getMeta(): Map<string, MetaRow>;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:172

The META.md rows this build synced, by slug.

#### Returns

`Map`\<`string`, [`MetaRow`](../../meta/row/interfaces/MetaRow.md)\>

***

### getPage()

```ts
getPage(slug): Page | undefined;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:162

The page with this slug, if the wiki has it.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `slug` | `string` |

#### Returns

[`Page`](../pages/interfaces/Page.md) \| `undefined`

***

### getPages()

```ts
getPages(): Page[];
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:157

The wiki's pages: the originals, and the special pages in the site's language.

#### Returns

[`Page`](../pages/interfaces/Page.md)[]

***

### getRenameHistory()

```ts
getRenameHistory(page): string[];
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:130

The names a page was renamed from.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `page` | `string` |

#### Returns

`string`[]

#### Implementation of

[`MetaHost`](../../meta/host/interfaces/MetaHost.md).[`getRenameHistory`](../../meta/host/interfaces/MetaHost.md#getrenamehistory)

***

### getText()

```ts
getText(name): string;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:140

A page's text.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`string`

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`getText`](../output-host/interfaces/OutputHost.md#gettext)

***

### toMarkdown()

```ts
toMarkdown(): Map<string, string>;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:167

The Markdown export of every page, by path. Pure: nothing is written.

#### Returns

`Map`\<`string`, `string`\>

***

### writeMeta()

```ts
writeMeta(): void;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:177

Writes the synced rows back to the wiki's META.md, atomically.

#### Returns

`void`

***

### open()

```ts
static open(repoPath, options?): Promise<Wiki>;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:87

Opens a wiki repository, validating the language options once.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `repoPath` | `string` |
| `options?` | [`WikiOptions`](../interfaces/WikiOptions.md) |

#### Returns

`Promise`\<`Wiki`\>
