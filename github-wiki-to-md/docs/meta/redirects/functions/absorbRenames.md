[@wikinder/github-wiki](../../../index.md) / [meta/redirects](../index.md) / absorbRenames

# Function: absorbRenames()

```ts
function absorbRenames(
   host, 
   pages, 
   rows
): void;
```

Defined in: github-wiki-to-md/lib/meta/redirects.ts:44

Turns names a page was renamed away from into redirect rows for it (language:
the page's current one), retargeting redirects whose target was renamed away.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `host` | `Pick`\<[`MetaHost`](../../host/interfaces/MetaHost.md), `"getRenameHistory"`\> |
| `pages` | readonly `string`[] |
| `rows` | `Map`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\> |

## Returns

`void`
