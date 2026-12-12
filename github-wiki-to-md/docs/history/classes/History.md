[**@wikinder/github-wiki**](../../index.md)

***

[@wikinder/github-wiki](../../index.md) / [history](../index.md) / History

# Class: History

Defined in: github-wiki-to-md/lib/history/index.ts:21

The wiki's git history through es-git: one walk feeds commit bounds, renames and changed paths.

## Methods

### changedPaths()

> **changedPaths**(`fromRef`): `string`[] \| `null`

Defined in: github-wiki-to-md/lib/history/index.ts:124

Paths changed since a ref; null means everything changed.

#### Parameters

##### fromRef

`string` \| `null`

#### Returns

`string`[] \| `null`

***

### commitBoundsFor()

> **commitBoundsFor**(`path`): [`CommitBounds`](../support/interfaces/CommitBounds.md)

Defined in: github-wiki-to-md/lib/history/index.ts:87

The oldest and newest commits touching a path, renames followed.

#### Parameters

##### path

`string`

#### Returns

[`CommitBounds`](../support/interfaces/CommitBounds.md)

***

### entryObject()

> **entryObject**(`entry`): `GitObject`

Defined in: github-wiki-to-md/lib/history/index.ts:56

The git object a tree entry names.

#### Parameters

##### entry

`TreeEntry`

#### Returns

`GitObject`

***

### headCommit()

> **headCommit**(): `Commit`

Defined in: github-wiki-to-md/lib/history/index.ts:46

The HEAD commit.

#### Returns

`Commit`

***

### headId()

> **headId**(): `string`

Defined in: github-wiki-to-md/lib/history/index.ts:41

The HEAD commit id.

#### Returns

`string`

***

### headTree()

> **headTree**(): `Tree`

Defined in: github-wiki-to-md/lib/history/index.ts:51

The HEAD tree.

#### Returns

`Tree`

***

### renameHistoryFor()

> **renameHistoryFor**(`path`): `string`[]

Defined in: github-wiki-to-md/lib/history/index.ts:107

The names a path was renamed from, most recent first.

#### Parameters

##### path

`string`

#### Returns

`string`[]

***

### rootEntries()

> **rootEntries**(): `TreeEntry`[]

Defined in: github-wiki-to-md/lib/history/index.ts:61

Every entry in the HEAD tree's root (the wiki is flat: no subtrees).

#### Returns

`TreeEntry`[]

***

### textFor()

> **textFor**(`name`): `string`

Defined in: github-wiki-to-md/lib/history/index.ts:71

A file's text, LF-normalized with invalid UTF-8 replaced.

#### Parameters

##### name

`string`

#### Returns

`string`

***

### treeEntry()

> **treeEntry**(`path`, `tree?`): `TreeEntry` \| `null`

Defined in: github-wiki-to-md/lib/history/index.ts:66

A path in the HEAD tree, or in the given one.

#### Parameters

##### path

`string`

##### tree?

`Tree`

#### Returns

`TreeEntry` \| `null`

***

### open()

> `static` **open**(`path`): `Promise`\<`History`\>

Defined in: github-wiki-to-md/lib/history/index.ts:31

#### Parameters

##### path

`string`

#### Returns

`Promise`\<`History`\>
