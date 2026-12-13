[@wikinder/github-wiki](../../../index.md) / [wiki/page](../index.md) / PageHost

# Interface: PageHost

Defined in: github-wiki-to-md/lib/wiki/page.ts:19

What a page reads from the wiki it belongs to.

## Extends

- [`FrontMatterHost`](../../front-matter/interfaces/FrontMatterHost.md)
- [`BodyHost`](../../front-matter/interfaces/BodyHost.md)

## Properties

| Property | Modifier | Type | Description | Inherited from | Defined in |
| ------ | ------ | ------ | ------ | ------ | ------ |
| <a id="property-sitelanguage"></a> `siteLanguage` | `readonly` | `string` \| `null` | The site's language. | [`FrontMatterHost`](../../front-matter/interfaces/FrontMatterHost.md).[`siteLanguage`](../../front-matter/interfaces/FrontMatterHost.md#property-sitelanguage) | github-wiki-to-md/lib/wiki/front-matter.ts:44 |
| <a id="property-supportedlanguages"></a> `supportedLanguages` | `readonly` | readonly `string`[] | The languages the site declares. | - | github-wiki-to-md/lib/wiki/page.ts:24 |
| <a id="property-unlistedpages"></a> `unlistedPages` | `readonly` | `ReadonlySet`\<`string`\> | Pages kept out of the home list. | [`FrontMatterHost`](../../front-matter/interfaces/FrontMatterHost.md).[`unlistedPages`](../../front-matter/interfaces/FrontMatterHost.md#property-unlistedpages) | github-wiki-to-md/lib/wiki/front-matter.ts:47 |

## Methods

### generatedPages()

```ts
generatedPages(): string[];
```

Defined in: github-wiki-to-md/lib/wiki/page.ts:30

The Markdown pages this build generates.

#### Returns

`string`[]

***

### getCommitBounds()

```ts
getCommitBounds(page): CommitBounds;
```

Defined in: github-wiki-to-md/lib/wiki/front-matter.ts:41

The commits touching a page.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `page` | `string` |

#### Returns

[`CommitBounds`](../../../git/support/interfaces/CommitBounds.md)

#### Inherited from

[`FrontMatterHost`](../../front-matter/interfaces/FrontMatterHost.md).[`getCommitBounds`](../../front-matter/interfaces/FrontMatterHost.md#getcommitbounds)

***

### getLinkIndex()

```ts
getLinkIndex(): LinkIndex;
```

Defined in: github-wiki-to-md/lib/wiki/front-matter.ts:56

The link index.

#### Returns

[`LinkIndex`](../../../markdown/names/interfaces/LinkIndex.md)

#### Inherited from

[`BodyHost`](../../front-matter/interfaces/BodyHost.md).[`getLinkIndex`](../../front-matter/interfaces/BodyHost.md#getlinkindex)

***

### getMeta()

```ts
getMeta(): ReadonlyMap<string, MetaRow>;
```

Defined in: github-wiki-to-md/lib/wiki/front-matter.ts:38

The META.md rows as the file holds them.

#### Returns

`ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\>

#### Inherited from

[`FrontMatterHost`](../../front-matter/interfaces/FrontMatterHost.md).[`getMeta`](../../front-matter/interfaces/FrontMatterHost.md#getmeta)

***

### getRoutes()

```ts
getRoutes(language): LinkRoutes;
```

Defined in: github-wiki-to-md/lib/wiki/page.ts:21

The link routes of one language.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `language` | `string` |

#### Returns

[`LinkRoutes`](../../../markdown/names/type-aliases/LinkRoutes.md)

***

### getText()

```ts
getText(name): string;
```

Defined in: github-wiki-to-md/lib/wiki/front-matter.ts:53

A page's text.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`string`

#### Inherited from

[`BodyHost`](../../front-matter/interfaces/BodyHost.md).[`getText`](../../front-matter/interfaces/BodyHost.md#gettext)

***

### hasPage()

```ts
hasPage(name): boolean;
```

Defined in: github-wiki-to-md/lib/wiki/page.ts:27

Whether the wiki holds a file.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`boolean`

***

### pageLanguage()

```ts
pageLanguage(name): string | null;
```

Defined in: github-wiki-to-md/lib/wiki/page.ts:33

The language of a page, by file name.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`string` \| `null`
