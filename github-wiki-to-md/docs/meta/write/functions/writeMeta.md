[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [meta/write](../index.md) / writeMeta

# Function: writeMeta()

> **writeMeta**(`metaPath`, `rows`): `void`

Defined in: github-wiki-to-md/lib/meta/write.ts:16

Writes the rows as META.md.

## Parameters

### metaPath

`string`

The META.md path.

### rows

`ReadonlyMap`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\>

The rows to write, sorted; no write when the file already matches.

## Returns

`void`
