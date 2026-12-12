[@wikinder/github-wiki](../../../index.md) / [markdown/html](../index.md) / rewriteHtmlStream

# Function: rewriteHtmlStream()

```ts
function rewriteHtmlStream(blocks, resolver): string[];
```

Defined in: github-wiki-to-md/lib/markdown/html.ts:62

Raw HTML blocks as one parse5 stream, wikilinks in text nodes rewritten.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `blocks` | readonly `string`[] |
| `resolver` | [`LinkResolver`](../../resolver/classes/LinkResolver.md) |

## Returns

`string`[]
