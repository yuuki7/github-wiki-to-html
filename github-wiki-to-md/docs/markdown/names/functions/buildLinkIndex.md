[@wikinder/github-wiki](../../../index.md) / [markdown/names](../index.md) / buildLinkIndex

# Function: buildLinkIndex()

```ts
function buildLinkIndex(pageSlugs, assetNames): LinkIndex;
```

Defined in: github-wiki-to-md/lib/markdown/names.ts:85

The lenient name index for a wiki's pages and assets.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `pageSlugs` | readonly `string`[] | The page names, in order. |
| `assetNames` | readonly `string`[] | The asset file names. |

## Returns

[`LinkIndex`](../interfaces/LinkIndex.md)

The lookup by exact spelling and by folded key.
