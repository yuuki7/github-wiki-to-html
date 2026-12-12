[@wikinder/github-wiki](../../../index.md) / [meta/write](../index.md) / sortDate

# Function: sortDate()

```ts
function sortDate(row, rows): string;
```

Defined in: github-wiki-to-md/lib/meta/write.ts:106

The creation date a row sorts by.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `row` | [`MetaRow`](../../row/interfaces/MetaRow.md) | The row. |
| `rows` | `ReadonlyMap`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\> | All rows, for a redirect's target. |

## Returns

`string`

Its own date, or its target's.
