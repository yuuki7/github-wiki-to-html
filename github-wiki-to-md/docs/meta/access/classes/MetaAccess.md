[@wikinder/github-wiki](../../../index.md) / [meta/access](../index.md) / MetaAccess

# Class: MetaAccess

Defined in: github-wiki-to-md/lib/meta/access.ts:23

The wiki's metadata file, as one object.

## Implements

- [`MetaHost`](../../host/interfaces/MetaHost.md)

## Constructors

### Constructor

```ts
new MetaAccess(source): MetaAccess;
```

Defined in: github-wiki-to-md/lib/meta/access.ts:27

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `source` | [`MetaSource`](../interfaces/MetaSource.md) |

#### Returns

`MetaAccess`

## Accessors

### metaPath

#### Get Signature

```ts
get metaPath(): string | null;
```

Defined in: github-wiki-to-md/lib/meta/access.ts:44

The META.md path, or null.

##### Returns

`string` \| `null`

***

### supportedLanguages

#### Get Signature

```ts
get supportedLanguages(): readonly string[];
```

Defined in: github-wiki-to-md/lib/meta/access.ts:48

The languages the site declares.

##### Returns

readonly `string`[]

The languages the site declares.

#### Implementation of

[`MetaHost`](../../host/interfaces/MetaHost.md).[`supportedLanguages`](../../host/interfaces/MetaHost.md#property-supportedlanguages)

***

### ungeneratedPages

#### Get Signature

```ts
get ungeneratedPages(): ReadonlySet<string>;
```

Defined in: github-wiki-to-md/lib/meta/access.ts:52

Pages never emitted as articles.

##### Returns

`ReadonlySet`\<`string`\>

Pages never emitted as articles.

#### Implementation of

[`MetaHost`](../../host/interfaces/MetaHost.md).[`ungeneratedPages`](../../host/interfaces/MetaHost.md#property-ungeneratedpages)

## Methods

### getChangedPaths()

```ts
getChangedPaths(fromRef): string[] | null;
```

Defined in: github-wiki-to-md/lib/meta/access.ts:56

Paths changed since a ref.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `fromRef` | `string` \| `null` |

#### Returns

`string`[] \| `null`

#### Implementation of

[`MetaHost`](../../host/interfaces/MetaHost.md).[`getChangedPaths`](../../host/interfaces/MetaHost.md#getchangedpaths)

***

### getCommitBounds()

```ts
getCommitBounds(page): CommitBounds;
```

Defined in: github-wiki-to-md/lib/meta/access.ts:35

The commits touching a path.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `page` | `string` |

#### Returns

[`CommitBounds`](../../../git/support/interfaces/CommitBounds.md)

#### Implementation of

[`MetaHost`](../../host/interfaces/MetaHost.md).[`getCommitBounds`](../../host/interfaces/MetaHost.md#getcommitbounds)

***

### getRenameHistory()

```ts
getRenameHistory(page): string[];
```

Defined in: github-wiki-to-md/lib/meta/access.ts:31

The names a path was renamed from.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `page` | `string` |

#### Returns

`string`[]

#### Implementation of

[`MetaHost`](../../host/interfaces/MetaHost.md).[`getRenameHistory`](../../host/interfaces/MetaHost.md#getrenamehistory)

***

### getText()

```ts
getText(name): string;
```

Defined in: github-wiki-to-md/lib/meta/access.ts:39

A page's text.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`string`

#### Implementation of

[`MetaHost`](../../host/interfaces/MetaHost.md).[`getText`](../../host/interfaces/MetaHost.md#gettext)

***

### rows()

```ts
rows(): ReadonlyMap<string, MetaRow>;
```

Defined in: github-wiki-to-md/lib/meta/access.ts:61

The rows as the file holds them; empty when no file is configured.

#### Returns

`ReadonlyMap`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\>

***

### sync()

```ts
sync(): Map<string, MetaRow>;
```

Defined in: github-wiki-to-md/lib/meta/access.ts:70

The rows synchronized with the history (the whole wiki, on first use).

#### Returns

`Map`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\>

***

### write()

```ts
write(): void;
```

Defined in: github-wiki-to-md/lib/meta/access.ts:89

Writes the synced rows back to META.md, atomically.

#### Returns

`void`
