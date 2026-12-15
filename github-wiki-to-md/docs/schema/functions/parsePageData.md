[@wikinder/github-wiki](../../index.md) / [schema](../index.md) / parsePageData

# Function: parsePageData()

```ts
function parsePageData(data, filePath): 
  | {
  author: string;
  creation_date: string;
  label?: "unlisted" | "unpublished";
  language?: string;
  listed?: boolean;
  modified_date: string;
  original_language?: string;
  slug: string;
  title: string;
  translation?: boolean;
  type: "article";
}
  | {
  label?: "unlisted" | "unpublished";
  language: string;
  slug: string;
  target_slug: string;
  title: string;
  type: "redirect";
}
  | {
  label?: "unlisted" | "unpublished";
  language?: string;
  slug: string;
  title: string;
  type: "special";
};
```

Defined in: [github-wiki-to-md/lib/schema.ts:106](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/schema.ts#L106)

Validates one content file's front matter.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `data` | `unknown` | The raw front matter. |
| `filePath` | `string` | Named in the error. |

## Returns

  \| \{
  `author`: `string`;
  `creation_date`: `string`;
  `label?`: `"unlisted"` \| `"unpublished"`;
  `language?`: `string`;
  `listed?`: `boolean`;
  `modified_date`: `string`;
  `original_language?`: `string`;
  `slug`: `string`;
  `title`: `string`;
  `translation?`: `boolean`;
  `type`: `"article"`;
\}
  \| \{
  `label?`: `"unlisted"` \| `"unpublished"`;
  `language`: `string`;
  `slug`: `string`;
  `target_slug`: `string`;
  `title`: `string`;
  `type`: `"redirect"`;
\}
  \| \{
  `label?`: `"unlisted"` \| `"unpublished"`;
  `language?`: `string`;
  `slug`: `string`;
  `title`: `string`;
  `type`: `"special"`;
\}

The parsed data, with defaults filled.
