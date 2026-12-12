[@wikinder/github-wiki](../../../index.md) / [wiki/routes](../index.md) / activeLanguages

# Function: activeLanguages()

```ts
function activeLanguages(
   versions, 
   translations, 
   siteLanguage
): string[];
```

Defined in: github-wiki-to-md/lib/wiki/routes.ts:52

Every language with output.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `versions` | `ReadonlyMap`\<`string`, `ReadonlyMap`\<`string`, `boolean`\>\> | The version map. |
| `translations` | readonly [`TranslationRecord`](../../translations/interfaces/TranslationRecord.md)[] | The translations. |
| `siteLanguage` | `string` \| `null` | The site's language, when it has one. |

## Returns

`string`[]

The languages, sorted.
