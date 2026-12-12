[@wikinder/github-wiki](../../../index.md) / [wiki/build](../index.md) / BuildHost

# Interface: BuildHost

Defined in: github-wiki-to-md/lib/wiki/build.ts:37

What the build reads from the wiki, and the settings it runs with.

## Extends

- [`MetaHost`](../../../meta/host/interfaces/MetaHost.md)
- [`OutputHost`](../../output-host/interfaces/OutputHost.md)

## Properties

| Property | Modifier | Type | Description | Inherited from | Defined in |
| ------ | ------ | ------ | ------ | ------ | ------ |
| <a id="property-history"></a> `history` | `readonly` | [`History`](../../../history/classes/History.md) | - | - | github-wiki-to-md/lib/wiki/build.ts:38 |
| <a id="property-ignoremeta"></a> `ignoreMeta` | `readonly` | `boolean` | - | - | github-wiki-to-md/lib/wiki/build.ts:40 |
| <a id="property-metapath"></a> `metaPath` | `readonly` | `string` | - | - | github-wiki-to-md/lib/wiki/build.ts:39 |
| <a id="property-prevhead"></a> `prevHead` | `readonly` | `string` \| `null` | - | - | github-wiki-to-md/lib/wiki/build.ts:41 |
| <a id="property-sitelanguage"></a> `siteLanguage` | `public` | `string` \| `null` | The site's default language. | [`OutputHost`](../../output-host/interfaces/OutputHost.md).[`siteLanguage`](../../output-host/interfaces/OutputHost.md#property-sitelanguage) | github-wiki-to-md/lib/wiki/output-host.ts:22 |
| <a id="property-supportedlanguages"></a> `supportedLanguages` | `public` | readonly `string`[] | The languages the site declares. | [`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`supportedLanguages`](../../../meta/host/interfaces/MetaHost.md#property-supportedlanguages) | github-wiki-to-md/lib/meta/host.ts:17 |
| <a id="property-translationsdir"></a> `translationsDir` | `readonly` | `string` \| `null` | - | - | github-wiki-to-md/lib/wiki/build.ts:42 |
| <a id="property-ungeneratedpages"></a> `ungeneratedPages` | `public` | `ReadonlySet`\<`string`\> | Pages never emitted as articles. | [`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`ungeneratedPages`](../../../meta/host/interfaces/MetaHost.md#property-ungeneratedpages) | github-wiki-to-md/lib/meta/host.ts:19 |
| <a id="property-unlistedpages"></a> `unlistedPages` | `public` | `ReadonlySet`\<`string`\> | Pages kept out of the home list. | [`OutputHost`](../../output-host/interfaces/OutputHost.md).[`unlistedPages`](../../output-host/interfaces/OutputHost.md#property-unlistedpages) | github-wiki-to-md/lib/wiki/output-host.ts:20 |

## Methods

### changedPaths()

```ts
changedPaths(fromRef): string[] | null;
```

Defined in: github-wiki-to-md/lib/meta/host.ts:21

Paths changed since a ref.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `fromRef` | `string` \| `null` |

#### Returns

`string`[] \| `null`

#### Inherited from

[`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`changedPaths`](../../../meta/host/interfaces/MetaHost.md#changedpaths)

***

### commitBoundsFor()

```ts
commitBoundsFor(path): CommitBounds;
```

Defined in: github-wiki-to-md/lib/meta/host.ts:13

The commits touching a path.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `path` | `string` |

#### Returns

[`CommitBounds`](../../../history/support/interfaces/CommitBounds.md)

#### Inherited from

[`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`commitBoundsFor`](../../../meta/host/interfaces/MetaHost.md#commitboundsfor)

***

### linkIndex()

```ts
linkIndex(): LinkIndex;
```

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:14

The wiki's link index.

#### Returns

[`LinkIndex`](../../../tags/names/interfaces/LinkIndex.md)

#### Inherited from

[`OutputHost`](../../output-host/interfaces/OutputHost.md).[`linkIndex`](../../output-host/interfaces/OutputHost.md#linkindex)

***

### renameHistoryFor()

```ts
renameHistoryFor(path): string[];
```

Defined in: github-wiki-to-md/lib/meta/host.ts:11

The names a path was renamed from.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `path` | `string` |

#### Returns

`string`[]

#### Inherited from

[`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`renameHistoryFor`](../../../meta/host/interfaces/MetaHost.md#renamehistoryfor)

***

### textFor()

```ts
textFor(name): string;
```

Defined in: github-wiki-to-md/lib/meta/host.ts:15

A page's text.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`string`

#### Inherited from

[`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`textFor`](../../../meta/host/interfaces/MetaHost.md#textfor)
