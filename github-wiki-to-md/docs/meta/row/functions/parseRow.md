[@wikinder/github-wiki](../../../index.md) / [meta/row](../index.md) / parseRow

# Function: parseRow()

```ts
function parseRow(line, lineNumber?): MetaRow | null;
```

Defined in: github-wiki-to-md/lib/meta/row.ts:118

Parses one META.md table line.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `line` | `string` | The line. |
| `lineNumber?` | `number` | Used in diagnostics, when known. |

## Returns

[`MetaRow`](../interfaces/MetaRow.md) \| `null`

The row, or null for a header, separator or blank line.
