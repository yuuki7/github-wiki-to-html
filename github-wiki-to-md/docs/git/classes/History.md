[@wikinder/github-wiki](../../index.md) / [git](../index.md) / History

# Class: History

Defined in: github-wiki-to-md/lib/git/index.ts:21

The wiki's git history through es-git: one walk feeds commit bounds, renames and changed paths.

## Methods

### getChangedPaths()

```ts
getChangedPaths(fromRef): string[] | null;
```

Defined in: github-wiki-to-md/lib/git/index.ts:135

Paths changed since a ref; null means everything changed.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `fromRef` | `string` \| `null` |

#### Returns

`string`[] \| `null`

***

### getCommitBounds()

```ts
getCommitBounds(path): CommitBounds;
```

Defined in: github-wiki-to-md/lib/git/index.ts:95

The oldest and newest commits touching a path, renames followed.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `path` | `string` |

#### Returns

[`CommitBounds`](../support/interfaces/CommitBounds.md)

***

### getEntryObject()

```ts
getEntryObject(entry): GitObject;
```

Defined in: github-wiki-to-md/lib/git/index.ts:59

The git object a tree entry names.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `entry` | `TreeEntry` |

#### Returns

`GitObject`

***

### getHeadCommit()

```ts
getHeadCommit(): Commit;
```

Defined in: github-wiki-to-md/lib/git/index.ts:49

The HEAD commit.

#### Returns

`Commit`

***

### getHeadId()

```ts
getHeadId(): string;
```

Defined in: github-wiki-to-md/lib/git/index.ts:44

The HEAD commit id.

#### Returns

`string`

***

### getHeadTree()

```ts
getHeadTree(): Tree;
```

Defined in: github-wiki-to-md/lib/git/index.ts:54

The HEAD tree.

#### Returns

`Tree`

***

### getRenameHistory()

```ts
getRenameHistory(path): string[];
```

Defined in: github-wiki-to-md/lib/git/index.ts:118

The names a path was renamed from, most recent first.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `path` | `string` |

#### Returns

`string`[]

***

### getRootEntries()

```ts
getRootEntries(): TreeEntry[];
```

Defined in: github-wiki-to-md/lib/git/index.ts:64

Every entry in the HEAD tree's root (the wiki is flat: no subtrees).

#### Returns

`TreeEntry`[]

***

### getText()

```ts
getText(name): string;
```

Defined in: github-wiki-to-md/lib/git/index.ts:74

A file's text, LF-normalized with invalid UTF-8 replaced; read once and kept.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`string`

***

### getTreeEntry()

```ts
getTreeEntry(path, tree?): TreeEntry | null;
```

Defined in: github-wiki-to-md/lib/git/index.ts:69

A path in the HEAD tree, or in the given one.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `path` | `string` |
| `tree?` | `Tree` |

#### Returns

`TreeEntry` \| `null`

***

### open()

```ts
static open(path): Promise<History>;
```

Defined in: github-wiki-to-md/lib/git/index.ts:34

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `path` | `string` |

#### Returns

`Promise`\<`History`\>
