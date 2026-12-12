[**@wikinder/github-wiki**](../../index.md)

***

[@wikinder/github-wiki](../../index.md) / [meta](../index.md) / syncMeta

# Function: syncMeta()

> **syncMeta**(`host`, `pages`, `metaPath`, `__namedParameters?`): `Map`\<`string`, [`MetaRow`](../interfaces/MetaRow.md)\>

Defined in: github-wiki-to-md/lib/meta.ts:289

The synced rows for these pages, by slug. Computing never writes; writeMeta does.

## Parameters

### host

[`MetaHost`](../interfaces/MetaHost.md)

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

`Map`\<`string`, [`MetaRow`](../interfaces/MetaRow.md)\>
