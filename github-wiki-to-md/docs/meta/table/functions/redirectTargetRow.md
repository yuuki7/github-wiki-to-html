[@wikinder/github-wiki](../../../index.md) / [meta/table](../index.md) / redirectTargetRow

# Function: redirectTargetRow()

```ts
function redirectTargetRow(rows, row): MetaRow | null;
```

Defined in: github-wiki-to-md/lib/meta/table.ts:91

The article row a redirect ultimately names, or null for a broken chain.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `rows` | `ReadonlyMap`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\> |
| `row` | [`MetaRow`](../../row/interfaces/MetaRow.md) |

## Returns

[`MetaRow`](../../row/interfaces/MetaRow.md) \| `null`
