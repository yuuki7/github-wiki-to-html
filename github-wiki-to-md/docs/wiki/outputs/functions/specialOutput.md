[@wikinder/github-wiki](../../../index.md) / [wiki/outputs](../index.md) / specialOutput

# Function: specialOutput()

```ts
function specialOutput(
   host, 
   name, 
   fileName, 
   routes?
): string;
```

Defined in: github-wiki-to-md/lib/wiki/outputs.ts:56

A special page's output, in the site's language when it has one.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `host` | [`OutputHost`](../../output-host/interfaces/OutputHost.md) | The wiki. |
| `name` | `string` | The page name (`Home`, `_Footer`). |
| `fileName` | `string` | Its file name. |
| `routes?` | [`LinkRoutes`](../../../markdown/names/type-aliases/LinkRoutes.md) | The language's link routes. |

## Returns

`string`

Front matter, then the rendered body.
