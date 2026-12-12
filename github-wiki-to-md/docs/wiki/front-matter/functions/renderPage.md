[@wikinder/github-wiki](../../../index.md) / [wiki/front-matter](../index.md) / renderPage

# Function: renderPage()

```ts
function renderPage(
   host, 
   name, 
   routes?
): string;
```

Defined in: github-wiki-to-md/lib/wiki/front-matter.ts:42

One page's body as GFM.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `host` | [`OutputHost`](../../output-host/interfaces/OutputHost.md) | The wiki it is read from. |
| `name` | `string` | The page file name. |
| `routes?` | [`LinkRoutes`](../../../markdown/names/type-aliases/LinkRoutes.md) | The link routes of the language rendered. |

## Returns

`string`

The rendered Markdown.
