[@wikinder/github-wiki](../../../index.md) / [wiki/page-views](../index.md) / pageView

# Function: pageView()

```ts
function pageView(
   host, 
   slug, 
   prepared
): WikiPage | undefined;
```

Defined in: github-wiki-to-md/lib/wiki/page-views.ts:58

The page with this slug, if the wiki has it.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `host` | [`OutputHost`](../../output-host/interfaces/OutputHost.md) | The wiki. |
| `slug` | `string` | The page name. |
| `prepared` | [`PreparedWiki`](../../build/interfaces/PreparedWiki.md) | The resolved wiki. |

## Returns

[`WikiPage`](../../pages/interfaces/WikiPage.md) \| `undefined`

The page view, or undefined.
