[@wikinder/github-wiki](../../../index.md) / [wiki/page-views](../index.md) / renderPageView

# Function: renderPageView()

```ts
function renderPageView(
   host, 
   slug, 
   prepared
): Page | undefined;
```

Defined in: github-wiki-to-md/lib/wiki/page-views.ts:58

The page with this slug, if the wiki has it.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `host` | [`OutputHost`](../../output-host/interfaces/OutputHost.md) | The wiki. |
| `slug` | `string` | The page name. |
| `prepared` | [`ResolvedWiki`](../../build/interfaces/ResolvedWiki.md) | The resolved wiki. |

## Returns

[`Page`](../../pages/interfaces/Page.md) \| `undefined`

The page view, or undefined.
