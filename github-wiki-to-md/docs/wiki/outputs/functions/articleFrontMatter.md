[@wikinder/github-wiki](../../../index.md) / [wiki/outputs](../index.md) / articleFrontMatter

# Function: articleFrontMatter()

```ts
function articleFrontMatter(
   host, 
   page, 
   meta, 
   language
): string;
```

Defined in: github-wiki-to-md/lib/wiki/outputs.ts:27

An article's front matter.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `host` | [`OutputHost`](../../output-host/interfaces/OutputHost.md) | The wiki. |
| `page` | `string` | The page file name. |
| `meta` | `ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\> | The META rows. |
| `language` | `string` | The page's effective language. |

## Returns

`string`

The YAML block, the opening `---` included.
