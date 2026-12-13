[@wikinder/github-wiki](../../../index.md) / [wiki/outputs](../index.md) / redirectOutputs

# Function: redirectOutputs()

```ts
function redirectOutputs(host, meta): Map<string, string>;
```

Defined in: github-wiki-to-md/lib/wiki/outputs.ts:39

One redirect page per redirect row, in the directory of the row's
normalized language: the language the page had under that name.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `host` | [`OutputHost`](../../output-host/interfaces/OutputHost.md) | The wiki. |
| `meta` | `ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\> | The META rows. |

## Returns

`Map`\<`string`, `string`\>

Output path to content.
