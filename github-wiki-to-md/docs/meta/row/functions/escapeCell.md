[@wikinder/github-wiki](../../../index.md) / [meta/row](../index.md) / escapeCell

# Function: escapeCell()

```ts
function escapeCell(text): string;
```

Defined in: github-wiki-to-md/lib/meta/row.ts:43

Escapes a value for one META.md table cell.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `text` | `string` \| `null` \| `undefined` | The raw value. |

## Returns

`string`

The value as one cell: pipes and backslashes escaped, newlines flattened.
