[@wikinder/github-wiki](../../../index.md) / [meta/rows](../index.md) / refreshRow

# Function: refreshRow()

```ts
function refreshRow(
   host, 
   page, 
   previous
): MetaRow;
```

Defined in: github-wiki-to-md/lib/meta/rows.ts:64

Rebuilds one article row, keeping curated fields and refreshing the date.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `host` | [`MetaHost`](../../host/interfaces/MetaHost.md) |
| `page` | `string` |
| `previous` | [`MetaRow`](../../row/interfaces/MetaRow.md) \| `null` |

## Returns

[`MetaRow`](../../row/interfaces/MetaRow.md)
