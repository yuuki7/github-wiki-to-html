[@wikinder/github-wiki](../../../index.md) / [wiki/page-views](../index.md) / pageViews

# Function: pageViews()

```ts
function pageViews(host, prepared): WikiPage[];
```

Defined in: github-wiki-to-md/lib/wiki/page-views.ts:44

Every page: the originals, and the special pages in the site's language.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `host` | [`OutputHost`](../../output-host/interfaces/OutputHost.md) | The wiki. |
| `prepared` | [`PreparedWiki`](../../build/interfaces/PreparedWiki.md) | The resolved wiki. |

## Returns

[`WikiPage`](../../pages/interfaces/WikiPage.md)[]

The page views.
