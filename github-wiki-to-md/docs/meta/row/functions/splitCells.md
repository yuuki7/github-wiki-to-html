[@wikinder/github-wiki](../../../index.md) / [meta/row](../index.md) / splitCells

# Function: splitCells()

```ts
function splitCells(line): string[];
```

Defined in: github-wiki-to-md/lib/meta/row.ts:61

Splits a table line into cells, undressing the backslash escapes.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `line` | `string` | One table line. |

## Returns

`string`[]

Its cells, trimmed.
