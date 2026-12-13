[@wikinder/github-wiki](../../../index.md) / [wiki/pages](../index.md) / originalRecords

# Function: originalRecords()

```ts
function originalRecords(
   history, 
   pages, 
   meta, 
   supportedLanguages, 
   settings?
): Map<string, OriginalPage>;
```

Defined in: github-wiki-to-md/lib/wiki/pages.ts:131

The original pages of this build.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `history` | [`History`](../../../git/classes/History.md) | The repository. |
| `pages` | readonly `string`[] | The generated page file names. |
| `meta` | `ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\> | The META rows. |
| `supportedLanguages` | readonly `string`[] | The site's declared languages. |
| `settings?` | [`LanguageSettings`](../interfaces/LanguageSettings.md) | The caller's detector and default, if any. |

## Returns

`Map`\<`string`, [`OriginalPage`](../interfaces/OriginalPage.md)\>

The originals by slug, each with its language.
