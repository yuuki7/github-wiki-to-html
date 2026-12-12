[@wikinder/github-wiki](../../../index.md) / [meta/host](../index.md) / MetaHost

# Interface: MetaHost

Defined in: github-wiki-to-md/lib/meta/host.ts:9

What the sync needs from the wiki: history queries, page text and build settings.

## Extended by

- [`BuildHost`](../../../wiki/build/interfaces/BuildHost.md)

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="property-supportedlanguages"></a> `supportedLanguages` | readonly `string`[] | The languages the site declares. | github-wiki-to-md/lib/meta/host.ts:17 |
| <a id="property-ungeneratedpages"></a> `ungeneratedPages` | `ReadonlySet`\<`string`\> | Pages never emitted as articles. | github-wiki-to-md/lib/meta/host.ts:19 |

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
