[@wikinder/github-wiki](../../../index.md) / [wiki/routes](../index.md) / verifyTranslationCompleteness

# Function: verifyTranslationCompleteness()

```ts
function verifyTranslationCompleteness(
   versions, 
   translations, 
   supportedLanguages, 
   siteLanguage, 
   rootNames
): void;
```

Defined in: github-wiki-to-md/lib/wiki/routes.ts:104

Refuses a missing version in a declared language.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `versions` | `ReadonlyMap`\<`string`, `ReadonlyMap`\<`string`, `boolean`\>\> | The version map. |
| `translations` | readonly [`TranslationRecord`](../../translations/interfaces/TranslationRecord.md)[] | The translations. |
| `supportedLanguages` | readonly `string`[] | The declared set; none declared, nothing required. |
| `siteLanguage` | `string` \| `null` | The site's language, counting as the specials' version. |
| `rootNames` | `ReadonlySet`\<`string`\> | The root file names, for whether Home or _Footer exist. |

## Returns

`void`
