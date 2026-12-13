[@wikinder/github-wiki](../../../index.md) / [wiki/build](../index.md) / resolveWiki

# Function: resolveWiki()

```ts
function resolveWiki(host): ResolvedWiki;
```

Defined in: github-wiki-to-md/lib/wiki/build.ts:147

Resolves the wiki once: pages, META.md, languages and routes.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `host` | [`BuildHost`](../interfaces/BuildHost.md) | The wiki and its settings. |

## Returns

[`ResolvedWiki`](../interfaces/ResolvedWiki.md)

Everything the outputs and the page readers need.
