[@wikinder/github-wiki](../../../index.md) / [wiki/write](../index.md) / writeOutputs

# Function: writeOutputs()

```ts
function writeOutputs(
   targetDir, 
   outputs, 
   metaPath, 
   metaRows
): void;
```

Defined in: github-wiki-to-md/lib/wiki/write.ts:65

Writes every output, removes stale generated files, then writes META.md.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `targetDir` | `string` |
| `outputs` | `ReadonlyMap`\<`string`, `string`\> |
| `metaPath` | `string` |
| `metaRows` | \| `ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\> \| `null` |

## Returns

`void`
