[@wikinder/github-wiki](../../../index.md) / [wiki/front-matter](../index.md) / FrontMatterHost

# Interface: FrontMatterHost

Defined in: github-wiki-to-md/lib/wiki/front-matter.ts:36

What front matter reads from the wiki.

## Extended by

- [`PageHost`](../../page/interfaces/PageHost.md)

## Properties

| Property | Modifier | Type | Description | Defined in |
| ------ | ------ | ------ | ------ | ------ |
| <a id="property-sitelanguage"></a> `siteLanguage` | `readonly` | `string` \| `null` | The site's language. | github-wiki-to-md/lib/wiki/front-matter.ts:44 |
| <a id="property-unlistedpages"></a> `unlistedPages` | `readonly` | `ReadonlySet`\<`string`\> | Pages kept out of the home list. | github-wiki-to-md/lib/wiki/front-matter.ts:47 |

## Methods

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

***

### getMeta()

```ts
getMeta(): ReadonlyMap<string, MetaRow>;
```

Defined in: github-wiki-to-md/lib/wiki/front-matter.ts:38

The META.md rows as the file holds them.

#### Returns

`ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\>
