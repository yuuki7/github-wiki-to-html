[@wikinder/github-wiki](../../../index.md) / [wiki/links](../index.md) / reroutedHref

# Function: reroutedHref()

```ts
function reroutedHref(
   href, 
   routes, 
   supportedLanguages
): string;
```

Defined in: github-wiki-to-md/lib/wiki/links.ts:56

One URL in the translation's language: the prefix its routes give the page,
then the escaped slug. URLs that are not page links are left as written.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `href` | `string` | The URL as written. |
| `routes` | [`LinkRoutes`](../../../tags/names/type-aliases/LinkRoutes.md) | The link routes of the translation's language. |
| `supportedLanguages` | readonly `string`[] | The site's declared languages. |

## Returns

`string`

The URL to write.
