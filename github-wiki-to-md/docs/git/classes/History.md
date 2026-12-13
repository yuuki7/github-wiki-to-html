[@wikinder/github-wiki](../../index.md) / [git](../index.md) / History

# Class: History

Defined in: github-wiki-to-md/lib/git/index.ts:21

The wiki's git history through es-git: one walk feeds commit bounds, renames and changed paths.

## Methods

### getChangedPaths()

```ts
getChangedPaths(fromRef): string[] | null;
```

Defined in: github-wiki-to-md/lib/git/index.ts:127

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

Defined in: github-wiki-to-md/lib/git/index.ts:87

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

Defined in: github-wiki-to-md/lib/git/index.ts:56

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

Defined in: github-wiki-to-md/lib/git/index.ts:46

The HEAD commit.

#### Returns

`Commit`

***

### getHeadId()

```ts
getHeadId(): string;
```

Defined in: github-wiki-to-md/lib/git/index.ts:41

The HEAD commit id.

#### Returns

`string`

***

### getHeadTree()

```ts
getHeadTree(): Tree;
```

Defined in: github-wiki-to-md/lib/git/index.ts:51

The HEAD tree.

#### Returns

`Tree`

***

### getRenameHistory()

```ts
getRenameHistory(path): string[];
```

Defined in: github-wiki-to-md/lib/git/index.ts:110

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

Defined in: github-wiki-to-md/lib/git/index.ts:61

Every entry in the HEAD tree's root (the wiki is flat: no subtrees).

#### Returns

`TreeEntry`[]

***

### getText()

```ts
getText(name): string;
```

Defined in: github-wiki-to-md/lib/git/index.ts:71

A file's text, LF-normalized with invalid UTF-8 replaced.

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

Defined in: github-wiki-to-md/lib/git/index.ts:66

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

Defined in: github-wiki-to-md/lib/git/index.ts:31

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `path` | `string` |

#### Returns

`Promise`\<`History`\>
