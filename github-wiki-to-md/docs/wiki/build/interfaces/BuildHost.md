[@wikinder/github-wiki](../../../index.md) / [wiki/build](../index.md) / BuildHost

# Interface: BuildHost

Defined in: github-wiki-to-md/lib/wiki/build.ts:33

What the build reads from the wiki, and the settings it runs with.

## Extends

- [`OutputHost`](../../output-host/interfaces/OutputHost.md)

## Properties

| Property | Modifier | Type | Description | Inherited from | Defined in |
| ------ | ------ | ------ | ------ | ------ | ------ |
| <a id="property-defaultlanguage"></a> `defaultLanguage` | `readonly` | `string` \| `null` | The fallback language, when the caller supplied one. | - | github-wiki-to-md/lib/wiki/build.ts:49 |
| <a id="property-detectlanguage"></a> `detectLanguage` | `readonly` | \| [`LanguageDetector`](../../../language/type-aliases/LanguageDetector.md) \| `null` | The language detector, when the caller supplied one. | - | github-wiki-to-md/lib/wiki/build.ts:46 |
| <a id="property-history"></a> `history` | `readonly` | [`History`](../../../git/classes/History.md) | - | - | github-wiki-to-md/lib/wiki/build.ts:34 |
| <a id="property-ignoremeta"></a> `ignoreMeta` | `readonly` | `boolean` | - | - | github-wiki-to-md/lib/wiki/build.ts:36 |
| <a id="property-metadata"></a> `metadata` | `readonly` | [`MetaAccess`](../../../meta/access/classes/MetaAccess.md) | META.md: rows, sync, write. | - | github-wiki-to-md/lib/wiki/build.ts:40 |
| <a id="property-metapath"></a> `metaPath` | `readonly` | `string` \| `null` | - | - | github-wiki-to-md/lib/wiki/build.ts:35 |
| <a id="property-prevhead"></a> `prevHead` | `readonly` | `string` \| `null` | - | - | github-wiki-to-md/lib/wiki/build.ts:37 |
| <a id="property-sitelanguage"></a> `siteLanguage` | `public` | `string` \| `null` | The site's default language. | [`OutputHost`](../../output-host/interfaces/OutputHost.md).[`siteLanguage`](../../output-host/interfaces/OutputHost.md#property-sitelanguage) | github-wiki-to-md/lib/wiki/output-host.ts:27 |
| <a id="property-supportedlanguages"></a> `supportedLanguages` | `public` | readonly `string`[] | The languages the site declares. | [`OutputHost`](../../output-host/interfaces/OutputHost.md).[`supportedLanguages`](../../output-host/interfaces/OutputHost.md#property-supportedlanguages) | github-wiki-to-md/lib/wiki/output-host.ts:21 |
| <a id="property-ungeneratedpages"></a> `ungeneratedPages` | `readonly` | `ReadonlySet`\<`string`\> | Pages never emitted as articles. | - | github-wiki-to-md/lib/wiki/build.ts:43 |
| <a id="property-unlistedpages"></a> `unlistedPages` | `public` | `ReadonlySet`\<`string`\> | Pages kept out of the home list. | [`OutputHost`](../../output-host/interfaces/OutputHost.md).[`unlistedPages`](../../output-host/interfaces/OutputHost.md#property-unlistedpages) | github-wiki-to-md/lib/wiki/output-host.ts:24 |

## Methods

### getCommitBounds()

```ts
getCommitBounds(page): CommitBounds;
```

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:18

The commits touching a page.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `page` | `string` |

#### Returns

[`CommitBounds`](../../../git/support/interfaces/CommitBounds.md)

#### Inherited from

[`OutputHost`](../../output-host/interfaces/OutputHost.md).[`getCommitBounds`](../../output-host/interfaces/OutputHost.md#getcommitbounds)

***

### getLinkIndex()

```ts
getLinkIndex(): LinkIndex;
```

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:15

The wiki's link index.

#### Returns

[`LinkIndex`](../../../markdown/names/interfaces/LinkIndex.md)

#### Inherited from

[`OutputHost`](../../output-host/interfaces/OutputHost.md).[`getLinkIndex`](../../output-host/interfaces/OutputHost.md#getlinkindex)

***

### getMeta()

```ts
getMeta(): ReadonlyMap<string, MetaRow>;
```

Defined in: github-wiki-to-md/lib/wiki/build.ts:52

The META rows, as last read or synced.

#### Returns

`ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\>

***

### getText()

```ts
getText(name): string;
```

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:12

A page's text.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`string`

#### Inherited from

[`OutputHost`](../../output-host/interfaces/OutputHost.md).[`getText`](../../output-host/interfaces/OutputHost.md#gettext)
