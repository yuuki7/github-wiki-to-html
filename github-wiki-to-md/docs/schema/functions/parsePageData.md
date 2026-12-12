[@wikinder/github-wiki](../../index.md) / [schema](../index.md) / parsePageData

# Function: parsePageData()

```ts
function parsePageData(data, filePath): 
  | {
  author: string;
  creation_date: string;
  kind: "article";
  language: string;
  listed?: boolean;
  modified_date: string;
  original_language?: string;
  slug: string;
  title: string;
  translation?: boolean;
}
  | {
  kind: "redirect";
  language: string;
  slug: string;
  target_slug: string;
  title: string;
}
  | {
  kind: "special";
  language?: string;
  slug: string;
  title: string;
};
```

Defined in: github-wiki-to-md/lib/schema.ts:89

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
  `kind`: `"article"`;
  `language`: `string`;
  `listed?`: `boolean`;
  `modified_date`: `string`;
  `original_language?`: `string`;
  `slug`: `string`;
  `title`: `string`;
  `translation?`: `boolean`;
\}
  \| \{
  `kind`: `"redirect"`;
  `language`: `string`;
  `slug`: `string`;
  `target_slug`: `string`;
  `title`: `string`;
\}
  \| \{
  `kind`: `"special"`;
  `language?`: `string`;
  `slug`: `string`;
  `title`: `string`;
\}

The parsed data, with defaults filled.
