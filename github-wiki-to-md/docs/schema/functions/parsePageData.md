[**@wikinder/github-wiki**](../../index.md)

***

[@wikinder/github-wiki](../../index.md) / [schema](../index.md) / parsePageData

# Function: parsePageData()

> **parsePageData**(`data`, `filePath`): \{ `author`: `string`; `creation_date`: `string`; `kind`: `"article"`; `language`: `string`; `listed?`: `boolean`; `modified_date`: `string`; `original_language?`: `string`; `slug`: `string`; `title`: `string`; `translation?`: `boolean`; \} \| \{ `kind`: `"redirect"`; `language`: `string`; `slug`: `string`; `target_slug`: `string`; `title`: `string`; \} \| \{ `kind`: `"special"`; `language?`: `string`; `slug`: `string`; `title`: `string`; \}

Defined in: github-wiki-to-md/lib/schema.ts:75

Validates one file's front matter, naming the file in the error.

## Parameters

### data

`unknown`

### filePath

`string`

## Returns

\{ `author`: `string`; `creation_date`: `string`; `kind`: `"article"`; `language`: `string`; `listed?`: `boolean`; `modified_date`: `string`; `original_language?`: `string`; `slug`: `string`; `title`: `string`; `translation?`: `boolean`; \} \| \{ `kind`: `"redirect"`; `language`: `string`; `slug`: `string`; `target_slug`: `string`; `title`: `string`; \} \| \{ `kind`: `"special"`; `language?`: `string`; `slug`: `string`; `title`: `string`; \}
