[@wikinder/github-wiki](../../../index.md) / [wiki/redirects](../index.md) / RedirectSource

# Interface: RedirectSource

Defined in: github-wiki-to-md/lib/wiki/redirects.ts:13

The rows a redirect output needs, and nothing else.

## Properties

| Property | Modifier | Type | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="property-metapath"></a> `metaPath` | `readonly` | `string` \| `null` | github-wiki-to-md/lib/wiki/redirects.ts:14 |
| <a id="property-ungeneratedpages"></a> `ungeneratedPages` | `readonly` | `ReadonlySet`\<`string`\> | github-wiki-to-md/lib/wiki/redirects.ts:15 |

## Methods

### getRenameHistory()

```ts
getRenameHistory(page): string[];
```

Defined in: github-wiki-to-md/lib/wiki/redirects.ts:16

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `page` | `string` |

#### Returns

`string`[]
