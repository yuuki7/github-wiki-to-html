[@wikinder/github-wiki](../../index.md) / [language](../index.md) / chineseVariant

# Function: chineseVariant()

```ts
function chineseVariant(code, text?): string;
```

Defined in: github-wiki-to-md/lib/language.ts:55

Which Chinese script a code names.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `code` | `string` | A Chinese code: `zh`, a region variant, or `zh-hant`. |
| `text?` | `string` | The text that decides the script when the code names no region. |

## Returns

`string`

`zh` (Simplified) or `zh-hant` (Traditional).
