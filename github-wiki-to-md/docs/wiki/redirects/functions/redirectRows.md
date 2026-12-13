[@wikinder/github-wiki](../../../index.md) / [wiki/redirects](../index.md) / redirectRows

# Function: redirectRows()

```ts
function redirectRows(
   host, 
   pages, 
   meta, 
   originals
): Map<string, MetaRow>;
```

Defined in: github-wiki-to-md/lib/wiki/redirects.ts:24

The redirect rows: META.md's redirect rows, and -- when no META.md is used
-- the old names of the rename history, as rows that are never written. A
name claimed twice is dropped with a warning.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `host` | [`RedirectSource`](../interfaces/RedirectSource.md) |
| `pages` | readonly `string`[] |
| `meta` | `ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\> |
| `originals` | `ReadonlyMap`\<`string`, [`OriginalPage`](../../pages/interfaces/OriginalPage.md)\> |

## Returns

`Map`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\>
