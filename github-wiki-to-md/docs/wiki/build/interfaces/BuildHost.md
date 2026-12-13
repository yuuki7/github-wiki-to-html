[@wikinder/github-wiki](../../../index.md) / [wiki/build](../index.md) / BuildHost

# Interface: BuildHost

Defined in: github-wiki-to-md/lib/wiki/build.ts:29

What the build reads from the wiki, and the settings it runs with.

## Extends

- [`MetaHost`](../../../meta/host/interfaces/MetaHost.md)
- [`OutputHost`](../../output-host/interfaces/OutputHost.md)

## Properties

| Property | Modifier | Type | Description | Inherited from | Defined in |
| ------ | ------ | ------ | ------ | ------ | ------ |
| <a id="property-history"></a> `history` | `readonly` | [`History`](../../../git/classes/History.md) | - | - | github-wiki-to-md/lib/wiki/build.ts:30 |
| <a id="property-ignoremeta"></a> `ignoreMeta` | `readonly` | `boolean` | - | - | github-wiki-to-md/lib/wiki/build.ts:32 |
| <a id="property-metapath"></a> `metaPath` | `readonly` | `string` | - | - | github-wiki-to-md/lib/wiki/build.ts:31 |
| <a id="property-prevhead"></a> `prevHead` | `readonly` | `string` \| `null` | - | - | github-wiki-to-md/lib/wiki/build.ts:33 |
| <a id="property-sitelanguage"></a> `siteLanguage` | `public` | `string` \| `null` | The site's default language. | [`OutputHost`](../../output-host/interfaces/OutputHost.md).[`siteLanguage`](../../output-host/interfaces/OutputHost.md#property-sitelanguage) | github-wiki-to-md/lib/wiki/output-host.ts:27 |
| <a id="property-supportedlanguages"></a> `supportedLanguages` | `public` | readonly `string`[] | The languages the site declares. | [`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`supportedLanguages`](../../../meta/host/interfaces/MetaHost.md#property-supportedlanguages) | github-wiki-to-md/lib/meta/host.ts:20 |
| <a id="property-ungeneratedpages"></a> `ungeneratedPages` | `public` | `ReadonlySet`\<`string`\> | Pages never emitted as articles. | [`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`ungeneratedPages`](../../../meta/host/interfaces/MetaHost.md#property-ungeneratedpages) | github-wiki-to-md/lib/meta/host.ts:23 |
| <a id="property-unlistedpages"></a> `unlistedPages` | `public` | `ReadonlySet`\<`string`\> | Pages kept out of the home list. | [`OutputHost`](../../output-host/interfaces/OutputHost.md).[`unlistedPages`](../../output-host/interfaces/OutputHost.md#property-unlistedpages) | github-wiki-to-md/lib/wiki/output-host.ts:24 |

## Methods

### getChangedPaths()

```ts
getChangedPaths(fromRef): string[] | null;
```

Defined in: github-wiki-to-md/lib/meta/host.ts:26

Paths changed since a ref.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `fromRef` | `string` \| `null` |

#### Returns

`string`[] \| `null`

#### Inherited from

[`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`getChangedPaths`](../../../meta/host/interfaces/MetaHost.md#getchangedpaths)

***

### getCommitBounds()

```ts
getCommitBounds(path): CommitBounds;
```

Defined in: github-wiki-to-md/lib/meta/host.ts:14

The commits touching a path.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `path` | `string` |

#### Returns

[`CommitBounds`](../../../git/support/interfaces/CommitBounds.md)

#### Inherited from

[`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`getCommitBounds`](../../../meta/host/interfaces/MetaHost.md#getcommitbounds)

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

### getRenameHistory()

```ts
getRenameHistory(path): string[];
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

[`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`getRenameHistory`](../../../meta/host/interfaces/MetaHost.md#getrenamehistory)

***

### getText()

```ts
getText(name): string;
```

Defined in: github-wiki-to-md/lib/meta/host.ts:17

A page's text.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`string`

#### Inherited from

[`MetaHost`](../../../meta/host/interfaces/MetaHost.md).[`getText`](../../../meta/host/interfaces/MetaHost.md#gettext)
