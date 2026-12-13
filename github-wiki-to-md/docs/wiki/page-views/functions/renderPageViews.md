[@wikinder/github-wiki](../../../index.md) / [wiki/page-views](../index.md) / renderPageViews

# Function: renderPageViews()

```ts
function renderPageViews(host, prepared): Page[];
```

Defined in: github-wiki-to-md/lib/wiki/page-views.ts:44

Every page: the originals, and the special pages in the site's language.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `host` | [`OutputHost`](../../output-host/interfaces/OutputHost.md) | The wiki. |
| `prepared` | [`ResolvedWiki`](../../build/interfaces/ResolvedWiki.md) | The resolved wiki. |

## Returns

[`Page`](../../pages/interfaces/Page.md)[]

The page views.
