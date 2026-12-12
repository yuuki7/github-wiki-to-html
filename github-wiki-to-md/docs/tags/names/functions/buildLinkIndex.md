[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [tags/names](../index.md) / buildLinkIndex

# Function: buildLinkIndex()

> **buildLinkIndex**(`pageSlugs`, `assetNames`): [`LinkIndex`](../interfaces/LinkIndex.md)

Defined in: github-wiki-to-md/lib/tags/names.ts:83

The lenient name index for a wiki's pages and assets.

## Parameters

### pageSlugs

readonly `string`[]

The page names, in order.

### assetNames

readonly `string`[]

The asset file names.

## Returns

[`LinkIndex`](../interfaces/LinkIndex.md)

The lookup by exact spelling and by folded key.
