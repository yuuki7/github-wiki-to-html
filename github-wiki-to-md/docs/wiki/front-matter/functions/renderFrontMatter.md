[@wikinder/github-wiki](../../../index.md) / [wiki/front-matter](../index.md) / renderFrontMatter

# Function: renderFrontMatter()

```ts
function renderFrontMatter(data): string;
```

Defined in: github-wiki-to-md/lib/wiki/front-matter.ts:23

Front matter as the site reads it: the opening `---` line and the YAML; the
caller closes it and leaves a blank line. Date values are quoted so they
stay strings.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `data` | `Record`\<`string`, `string` \| `boolean`\> | The front matter fields. |

## Returns

`string`

The YAML block, the opening `---` included.
