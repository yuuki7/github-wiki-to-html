[@wikinder/github-wiki](../../../index.md) / [wiki/links](../index.md) / rerouteLinks

# Function: rerouteLinks()

```ts
function rerouteLinks(
   body, 
   routes, 
   supportedLanguages
): string;
```

Defined in: github-wiki-to-md/lib/wiki/links.ts:113

Re-routes every internal Markdown link of a translated body, leaving all
other bytes (code, HTML, spacing) as written. Raw HTML anchors are not
rerouted: a partial HTML node cannot be parsed back without changing it.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `body` | `string` | The translated GFM. |
| `routes` | [`LinkRoutes`](../../../tags/names/type-aliases/LinkRoutes.md) | The link routes of the translation's language. |
| `supportedLanguages` | readonly `string`[] | The site's declared languages. |

## Returns

`string`

The body with page links rerouted.
