[@wikinder/github-wiki](../../../index.md) / [markdown/render](../index.md) / render

# Function: render()

```ts
function render(source, options?): string;
```

Defined in: github-wiki-to-md/lib/markdown/render.ts:17

Converts one page of GitHub Wiki Markdown to GFM.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `source` | `string` | The wiki Markdown. |
| `options?` | \{ `getLinkIndex?`: [`LinkIndex`](../../names/interfaces/LinkIndex.md); `routes?`: [`LinkRoutes`](../../names/type-aliases/LinkRoutes.md); \} | The wiki's name index, and the language's link routes. |
| `options.getLinkIndex?` | [`LinkIndex`](../../names/interfaces/LinkIndex.md) | - |
| `options.routes?` | [`LinkRoutes`](../../names/type-aliases/LinkRoutes.md) | - |

## Returns

`string`

Standard GFM Markdown.
