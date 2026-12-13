[@wikinder/github-wiki](../../../index.md) / [wiki/front-matter](../index.md) / pageFrontMatter

# Function: pageFrontMatter()

```ts
function pageFrontMatter(
   host, 
   name, 
   slug, 
   language
): string;
```

Defined in: github-wiki-to-md/lib/wiki/front-matter.ts:100

A page's front matter: an article's, or a special page's.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `host` | [`FrontMatterHost`](../interfaces/FrontMatterHost.md) | The wiki. |
| `name` | `string` | The page file name. |
| `slug` | `string` | The page slug. |
| `language` | `string` \| `null` | The page's effective language. |

## Returns

`string`

The YAML block, the opening `---` included.
