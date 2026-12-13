[@wikinder/github-wiki](../../../index.md) / [wiki/routes](../index.md) / routesForLanguage

# Function: routesForLanguage()

```ts
function routesForLanguage(
   meta, 
   language, 
   supportedLanguages
): LinkRoutes;
```

Defined in: github-wiki-to-md/lib/wiki/routes.ts:131

The link routes of one language: for each old name, the directory its links
use from a page in this language (its own language's, at the root, or the
reader's). Other pages sit at the root.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `meta` | `ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\> | The META.md rows. |
| `language` | `string` | The reading language. |
| `supportedLanguages` | readonly `string`[] | The site's declared languages. |

## Returns

[`LinkRoutes`](../../../markdown/names/type-aliases/LinkRoutes.md)

Slug to URL prefix.
