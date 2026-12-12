[@wikinder/github-wiki](../../../index.md) / [meta/rows](../index.md) / inheritedRow

# Function: inheritedRow()

```ts
function inheritedRow(
   host, 
   previously, 
   page, 
   slug
): MetaRow | null;
```

Defined in: github-wiki-to-md/lib/meta/rows.ts:36

The article row to inherit for a page: its slug, then its former names.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `host` | [`MetaHost`](../../host/interfaces/MetaHost.md) |
| `previously` | `ReadonlyMap`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\> |
| `page` | `string` |
| `slug` | `string` |

## Returns

[`MetaRow`](../../row/interfaces/MetaRow.md) \| `null`
