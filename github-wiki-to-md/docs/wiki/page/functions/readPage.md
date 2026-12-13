[@wikinder/github-wiki](../../../index.md) / [wiki/page](../index.md) / readPage

# Function: readPage()

```ts
function readPage(host, slug): Page | undefined;
```

Defined in: github-wiki-to-md/lib/wiki/page.ts:73

One page, by slug, or undefined when the wiki has no such page.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `host` | [`PageHost`](../interfaces/PageHost.md) | The wiki. |
| `slug` | `string` | The page name. |

## Returns

[`Page`](../classes/Page.md) \| `undefined`

The page.
