[@wikinder/github-wiki](../../../index.md) / [wiki/routes](../index.md) / versionMap

# Function: versionMap()

```ts
function versionMap(originals): VersionMap;
```

Defined in: github-wiki-to-md/lib/wiki/routes.ts:22

Which languages each page exists in.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `originals` | `ReadonlyMap`\<`string`, [`OriginalPage`](../../pages/interfaces/OriginalPage.md)\> | The original pages. |

## Returns

[`VersionMap`](../type-aliases/VersionMap.md)

Slug to language to "is a translation".
