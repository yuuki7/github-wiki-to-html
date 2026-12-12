[@wikinder/github-wiki](../../../index.md) / [meta/write](../index.md) / writtenLanguage

# Function: writtenLanguage()

```ts
function writtenLanguage(row, rows): string;
```

Defined in: github-wiki-to-md/lib/meta/write.ts:71

The language cell to write for a row.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `row` | [`MetaRow`](../../row/interfaces/MetaRow.md) | The row. |
| `rows` | `ReadonlyMap`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\> | All rows, for a redirect's target. |

## Returns

`string`

The target's language left empty for a redirect.
