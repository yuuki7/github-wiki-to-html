[@wikinder/github-wiki](../../index.md) / [wiki](../index.md) / Wiki

# Class: Wiki

Defined in: github-wiki-to-md/lib/wiki/index.ts:29

A GitHub Wiki repository: its pages, history and metadata, with the Markdown
export as one capability. Reading a page reads that page; the export is the
only operation that resolves the whole wiki.

## Implements

- [`PageHost`](../page/interfaces/PageHost.md)
- [`OutputHost`](../output-host/interfaces/OutputHost.md)

## Properties

| Property | Modifier | Type | Description | Defined in |
| ------ | ------ | ------ | ------ | ------ |
| <a id="defaultlanguage"></a> `defaultLanguage` | `readonly` | `string` \| `null` | The fallback language, when the caller supplied one. | github-wiki-to-md/lib/wiki/index.ts:57 |
| <a id="detectlanguage"></a> `detectLanguage` | `readonly` | \| [`LanguageDetector`](../../language/type-aliases/LanguageDetector.md) \| `null` | The language detector, when the caller supplied one. | github-wiki-to-md/lib/wiki/index.ts:54 |
| <a id="history"></a> `history` | `readonly` | [`History`](../../git/classes/History.md) | - | github-wiki-to-md/lib/wiki/index.ts:30 |
| <a id="ignoremeta"></a> `ignoreMeta` | `readonly` | `boolean` | Whether the committed META.md is disregarded. | github-wiki-to-md/lib/wiki/index.ts:39 |
| <a id="metadata"></a> `metadata` | `readonly` | [`MetaAccess`](../../meta/access/classes/MetaAccess.md) | META.md: rows, sync, write. | github-wiki-to-md/lib/wiki/index.ts:62 |
| <a id="metapath"></a> `metaPath` | `readonly` | `string` \| `null` | The wiki's META.md, read and written by the build; null when none is used. | github-wiki-to-md/lib/wiki/index.ts:51 |
| <a id="prevhead"></a> `prevHead` | `readonly` | `string` \| `null` | The wiki HEAD of the previous build, for an incremental META sync. | github-wiki-to-md/lib/wiki/index.ts:42 |
| <a id="sitelanguage"></a> `siteLanguage` | `readonly` | `string` \| `null` | The site's default language. | github-wiki-to-md/lib/wiki/index.ts:45 |
| <a id="supportedlanguages"></a> `supportedLanguages` | `readonly` | readonly `string`[] | The languages the site declares. | github-wiki-to-md/lib/wiki/index.ts:48 |
| <a id="ungeneratedpages"></a> `ungeneratedPages` | `readonly` | `ReadonlySet`\<`string`\> | Pages never emitted as articles. | github-wiki-to-md/lib/wiki/index.ts:33 |
| <a id="unlistedpages"></a> `unlistedPages` | `readonly` | `ReadonlySet`\<`string`\> | Pages kept out of the home list. | github-wiki-to-md/lib/wiki/index.ts:36 |

## Accessors

### head

#### Get Signature

```ts
get head(): string;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:109

The wiki's HEAD commit id.

##### Returns

`string`

## Methods

### generatedPages()

```ts
generatedPages(): string[];
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:162

The Markdown pages this build generates.

#### Returns

`string`[]

#### Implementation of

[`PageHost`](../page/interfaces/PageHost.md).[`generatedPages`](../page/interfaces/PageHost.md#generatedpages)

***

### getCommitBounds()

```ts
getCommitBounds(page): CommitBounds;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:195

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

Defined in: github-wiki-to-md/lib/wiki/index.ts:151

The link index, built once.

#### Returns

[`LinkIndex`](../../markdown/names/interfaces/LinkIndex.md)

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`getLinkIndex`](../output-host/interfaces/OutputHost.md#getlinkindex)

***

### getMeta()

```ts
getMeta(): ReadonlyMap<string, MetaRow>;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:136

The META.md rows, as the file holds them (empty with ignoreMeta).

#### Returns

`ReadonlyMap`\<`string`, [`MetaRow`](../../meta/row/interfaces/MetaRow.md)\>

#### Implementation of

[`PageHost`](../page/interfaces/PageHost.md).[`getMeta`](../page/interfaces/PageHost.md#getmeta)

***

### getPage()

```ts
getPage(slug): Page | undefined;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:121

The page with this slug, if the wiki has it.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `slug` | `string` |

#### Returns

[`Page`](../page/classes/Page.md) \| `undefined`

***

### getPages()

```ts
getPages(): Page[];
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:131

The wiki's pages: the generated originals, and the special pages.

#### Returns

[`Page`](../page/classes/Page.md)[]

***

### getRoutes()

```ts
getRoutes(language): LinkRoutes;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:179

The link routes of one language: where internal links to each page point.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `language` | `string` |

#### Returns

[`LinkRoutes`](../../markdown/names/type-aliases/LinkRoutes.md)

#### Implementation of

[`PageHost`](../page/interfaces/PageHost.md).[`getRoutes`](../page/interfaces/PageHost.md#getroutes)

***

### getSpecialPage()

```ts
getSpecialPage(name): Page | undefined;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:126

The special page with this name (Home, _Header, _Footer, _Sidebar), if the wiki has it.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `"Home"` \| `"_Header"` \| `"_Footer"` \| `"_Sidebar"` |

#### Returns

[`Page`](../page/classes/Page.md) \| `undefined`

***

### getText()

```ts
getText(name): string;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:116

A page's raw text, by file name.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`string`

#### Implementation of

[`OutputHost`](../output-host/interfaces/OutputHost.md).[`getText`](../output-host/interfaces/OutputHost.md#gettext)

***

### hasPage()

```ts
hasPage(name): boolean;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:157

Whether the wiki holds a file.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`boolean`

#### Implementation of

[`PageHost`](../page/interfaces/PageHost.md).[`hasPage`](../page/interfaces/PageHost.md#haspage)

***

### pageLanguage()

```ts
pageLanguage(name): string | null;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:167

The language of a page, by file name: a special page's is the site's.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`string` \| `null`

#### Implementation of

[`PageHost`](../page/interfaces/PageHost.md).[`pageLanguage`](../page/interfaces/PageHost.md#pagelanguage)

***

### syncMeta()

```ts
syncMeta(): Map<string, MetaRow>;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:141

META.md synchronized with the history (the whole wiki, on first use).

#### Returns

`Map`\<`string`, [`MetaRow`](../../meta/row/interfaces/MetaRow.md)\>

***

### toMarkdown()

```ts
toMarkdown(): Map<string, OutputContent>;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:188

The Markdown export of every page, by path. Pure: nothing is written.

#### Returns

`Map`\<`string`, [`OutputContent`](../write/type-aliases/OutputContent.md)\>

***

### writeMeta()

```ts
writeMeta(): void;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:146

Writes the synced rows back to the wiki's META.md, atomically.

#### Returns

`void`

***

### open()

```ts
static open(repoPath, options?): Promise<Wiki>;
```

Defined in: github-wiki-to-md/lib/wiki/index.ts:101

Opens a wiki repository, validating the language options once.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `repoPath` | `string` | The repository's path. |
| `options?` | [`WikiOptions`](../settings/interfaces/WikiOptions.md) | The build's settings. |

#### Returns

`Promise`\<`Wiki`\>

The wiki.
