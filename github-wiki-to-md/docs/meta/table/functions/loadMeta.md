[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [meta/table](../index.md) / loadMeta

# Function: loadMeta()

> **loadMeta**(`metaPath`, `options?`): `Map`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\>

Defined in: github-wiki-to-md/lib/meta/table.ts:15

The rows already in META.md.

## Parameters

### metaPath

`string`

The META.md path.

### options?

`ignoreMeta` reads nothing.

#### ignoreMeta?

`boolean` = `false`

## Returns

`Map`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\>

The rows by slug: redirects' empty languages filled from their targets.
