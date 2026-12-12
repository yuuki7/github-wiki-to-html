[@wikinder/github-wiki](../../../index.md) / [meta/sync](../index.md) / syncMeta

# Function: syncMeta()

```ts
function syncMeta(
   host, 
   pages, 
   metaPath, 
   __namedParameters?
): Map<string, MetaRow>;
```

Defined in: github-wiki-to-md/lib/meta/sync.ts:55

The synced META rows for these pages; MetaHost says what it reads.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `host` | [`MetaHost`](../../host/interfaces/MetaHost.md) |
| `pages` | readonly `string`[] |
| `metaPath` | `string` |
| `__namedParameters?` | \{ `ignoreMeta?`: `boolean`; `prevHead?`: `string` \| `null`; \} |
| `__namedParameters.ignoreMeta?` | `boolean` |
| `__namedParameters.prevHead?` | `string` \| `null` |

## Returns

`Map`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\>
