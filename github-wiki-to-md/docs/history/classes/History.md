[**@wikinder/github-wiki**](../../index.md)

***

[@wikinder/github-wiki](../../index.md) / [history](../index.md) / History

# Class: History

Defined in: github-wiki-to-md/lib/history.ts:39

The wiki's git history through es-git: one walk feeds commit bounds, renames and changed paths.

## Methods

### changedPaths()

> **changedPaths**(`fromRef`): `string`[] \| `null`

Defined in: github-wiki-to-md/lib/history.ts:142

#### Parameters

##### fromRef

`string` \| `null`

#### Returns

`string`[] \| `null`

***

### commitBoundsFor()

> **commitBoundsFor**(`path`): [`CommitBounds`](../interfaces/CommitBounds.md)

Defined in: github-wiki-to-md/lib/history.ts:104

#### Parameters

##### path

`string`

#### Returns

[`CommitBounds`](../interfaces/CommitBounds.md)

***

### entryObject()

> **entryObject**(`entry`): `GitObject`

Defined in: github-wiki-to-md/lib/history.ts:70

#### Parameters

##### entry

`TreeEntry`

#### Returns

`GitObject`

***

### headCommit()

> **headCommit**(): `Commit`

Defined in: github-wiki-to-md/lib/history.ts:62

#### Returns

`Commit`

***

### headId()

> **headId**(): `string`

Defined in: github-wiki-to-md/lib/history.ts:58

#### Returns

`string`

***

### headTree()

> **headTree**(): `Tree`

Defined in: github-wiki-to-md/lib/history.ts:66

#### Returns

`Tree`

***

### parentsOf()

> **parentsOf**(`commitId`): `string`[]

Defined in: github-wiki-to-md/lib/history.ts:181

#### Parameters

##### commitId

`string`

#### Returns

`string`[]

***

### renameHistoryFor()

> **renameHistoryFor**(`path`): `string`[]

Defined in: github-wiki-to-md/lib/history.ts:124

#### Parameters

##### path

`string`

#### Returns

`string`[]

***

### revParse()

> **revParse**(`ref`): `string` \| `null`

Defined in: github-wiki-to-md/lib/history.ts:170

#### Parameters

##### ref

`string`

#### Returns

`string` \| `null`

***

### rootEntries()

> **rootEntries**(): `TreeEntry`[]

Defined in: github-wiki-to-md/lib/history.ts:75

Every entry in the HEAD tree's root (the wiki is flat: no subtrees).

#### Returns

`TreeEntry`[]

***

### textFor()

> **textFor**(`name`): `string`

Defined in: github-wiki-to-md/lib/history.ts:87

#### Parameters

##### name

`string`

#### Returns

`string`

***

### treeEntry()

> **treeEntry**(`path`, `tree?`): `TreeEntry` \| `null`

Defined in: github-wiki-to-md/lib/history.ts:81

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

Defined in: github-wiki-to-md/lib/history.ts:49

#### Parameters

##### path

`string`

#### Returns

`Promise`\<`History`\>
