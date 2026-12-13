[@wikinder/github-wiki](../../../index.md) / [wiki/build](../index.md) / prepareWiki

# Function: prepareWiki()

```ts
function prepareWiki(host): PreparedWiki;
```

Defined in: github-wiki-to-md/lib/wiki/build.ts:123

Resolves the wiki once: pages, META.md, languages and routes.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `host` | [`BuildHost`](../interfaces/BuildHost.md) | The wiki and its settings. |

## Returns

[`PreparedWiki`](../interfaces/PreparedWiki.md)

Everything the outputs and the page readers need.
