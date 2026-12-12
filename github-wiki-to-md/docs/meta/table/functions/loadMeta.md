[@wikinder/github-wiki](../../../index.md) / [meta/table](../index.md) / loadMeta

# Function: loadMeta()

```ts
function loadMeta(metaPath, options?): Map<string, MetaRow>;
```

Defined in: github-wiki-to-md/lib/meta/table.ts:18

The rows already in META.md.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `metaPath` | `string` | The META.md path. |
| `options?` | \{ `ignoreMeta?`: `boolean`; \} | `ignoreMeta` reads nothing. |
| `options.ignoreMeta?` | `boolean` | - |

## Returns

`Map`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\>

The rows by slug: redirects' empty languages filled from their targets.
