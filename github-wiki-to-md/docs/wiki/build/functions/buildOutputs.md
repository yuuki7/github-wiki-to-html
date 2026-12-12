[@wikinder/github-wiki](../../../index.md) / [wiki/build](../index.md) / buildOutputs

# Function: buildOutputs()

```ts
function buildOutputs(host): {
  metaRows: Map<string, MetaRow>;
  outputs: Map<string, string>;
};
```

Defined in: github-wiki-to-md/lib/wiki/build.ts:101

Every output the build produces, and the synced META rows to write back.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `host` | [`BuildHost`](../interfaces/BuildHost.md) |

## Returns

```ts
{
  metaRows: Map<string, MetaRow>;
  outputs: Map<string, string>;
}
```

| Name | Type | Defined in |
| ------ | ------ | ------ |
| `metaRows` | `Map`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\> | github-wiki-to-md/lib/wiki/build.ts:103 |
| `outputs` | `Map`\<`string`, `string`\> | github-wiki-to-md/lib/wiki/build.ts:103 |
