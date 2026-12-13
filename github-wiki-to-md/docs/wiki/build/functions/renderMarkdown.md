[@wikinder/github-wiki](../../../index.md) / [wiki/build](../index.md) / renderMarkdown

# Function: renderMarkdown()

```ts
function renderMarkdown(host, prepared): Map<string, string>;
```

Defined in: github-wiki-to-md/lib/wiki/build.ts:149

Every output of a prepared wiki.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `host` | [`BuildHost`](../interfaces/BuildHost.md) | The wiki and its settings. |
| `prepared` | [`ResolvedWiki`](../interfaces/ResolvedWiki.md) | The resolved pages and routes. |

## Returns

`Map`\<`string`, `string`\>

Output path to content.
