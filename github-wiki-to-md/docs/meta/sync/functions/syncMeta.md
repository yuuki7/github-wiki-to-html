[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [meta/sync](../index.md) / syncMeta

# Function: syncMeta()

> **syncMeta**(`host`, `pages`, `metaPath`, `__namedParameters?`): `Map`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\>

Defined in: github-wiki-to-md/lib/meta/sync.ts:49

The synced META rows for these pages; MetaHost says what it reads.

## Parameters

### host

[`MetaHost`](../../host/interfaces/MetaHost.md)

### pages

readonly `string`[]

### metaPath

`string`

### \_\_namedParameters?

#### ignoreMeta?

`boolean` = `false`

#### prevHead?

`string` \| `null` = `null`

## Returns

`Map`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\>
