[@wikinder/github-wiki](../../index.md) / [index](../index.md) / Wiki

# Class: Wiki

Defined in: [github-wiki-to-md/lib/index.ts:36](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/index.ts#L36)

A GitHub Wiki repository: its pages, history and metadata, with the Markdown
export as one capability. Reading a page reads that page; the export and
the metadata sync are the operations that resolve the whole wiki.

## Accessors

### head

#### Get Signature

```ts
get head(): string;
```

Defined in: [github-wiki-to-md/lib/index.ts:98](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/index.ts#L98)

The wiki's HEAD commit id.

##### Returns

`string`

## Methods

### getMetadata()

```ts
getMetadata(slug): WikiMetaRow | undefined;
```

Defined in: [github-wiki-to-md/lib/index.ts:147](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/index.ts#L147)

One page's META row, synced with the history -- the row the export
writes its front matter from. None when no metadata file is used.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `slug` | `string` |

#### Returns

[`WikiMetaRow`](../interfaces/WikiMetaRow.md) \| `undefined`

***

### getMetaRows()

```ts
getMetaRows(): Map<string, WikiMetaRow>;
```

Defined in: [github-wiki-to-md/lib/index.ts:139](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/index.ts#L139)

The META rows as the file holds them (empty with no file or ignoreMeta).

#### Returns

`Map`\<`string`, [`WikiMetaRow`](../interfaces/WikiMetaRow.md)\>

***

### getPage()

```ts
getPage(slug): WikiPage | undefined;
```

Defined in: [github-wiki-to-md/lib/index.ts:108](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/index.ts#L108)

The page with this slug, if the wiki has it.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `slug` | `string` |

#### Returns

[`WikiPage`](WikiPage.md) \| `undefined`

***

### getPages()

```ts
getPages(): WikiPage[];
```

Defined in: [github-wiki-to-md/lib/index.ts:126](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/index.ts#L126)

The wiki's pages: the generated originals, and the special pages.

#### Returns

[`WikiPage`](WikiPage.md)[]

***

### getText()

```ts
getText(name): string;
```

Defined in: [github-wiki-to-md/lib/index.ts:103](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/index.ts#L103)

A page's raw text, by file name in the wiki root.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`string`

***

### syncMeta()

```ts
syncMeta(): Map<string, WikiMetaRow>;
```

Defined in: [github-wiki-to-md/lib/index.ts:152](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/index.ts#L152)

META.md synchronized with the history as it stands now.

#### Returns

`Map`\<`string`, [`WikiMetaRow`](../interfaces/WikiMetaRow.md)\>

***

### toMarkdown()

```ts
toMarkdown(): Map<string, WikiOutputContent>;
```

Defined in: [github-wiki-to-md/lib/index.ts:166](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/index.ts#L166)

The Markdown export of every page, by path. Pure: nothing is written.
The metadata is re-synced first, so the export never reads rows a
page read earlier left stale.

#### Returns

`Map`\<`string`, [`WikiOutputContent`](../type-aliases/WikiOutputContent.md)\>

***

### writeMeta()

```ts
writeMeta(): void;
```

Defined in: [github-wiki-to-md/lib/index.ts:157](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/index.ts#L157)

Writes the synced rows back to the metadata file, atomically.

#### Returns

`void`

***

### open()

```ts
static open(wikiDirectory, options?): Promise<Wiki>;
```

Defined in: [github-wiki-to-md/lib/index.ts:89](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/index.ts#L89)

Opens a wiki repository. The site language is normalized once, here:
an unusable value becomes "und" for every later use.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `wikiDirectory` | `string` | The wiki's local working directory (a git repository; never a URL). |
| `options?` | [`WikiOptions`](../interfaces/WikiOptions.md) | The build's settings. |

#### Returns

`Promise`\<`Wiki`\>

The wiki.
