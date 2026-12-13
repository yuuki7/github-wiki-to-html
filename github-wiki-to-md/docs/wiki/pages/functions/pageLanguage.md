[@wikinder/github-wiki](../../../index.md) / [wiki/pages](../index.md) / pageLanguage

# Function: pageLanguage()

```ts
function pageLanguage(
   history, 
   page, 
   meta, 
   supportedLanguages, 
   settings?
): string | null;
```

Defined in: github-wiki-to-md/lib/wiki/pages.ts:96

The effective language of a page.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `history` | [`History`](../../../git/classes/History.md) | The repository. |
| `page` | `string` | The page file name. |
| `meta` | `ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\> | The META rows. |
| `supportedLanguages` | readonly `string`[] | The site's declared languages. |
| `settings?` | [`LanguageSettings`](../interfaces/LanguageSettings.md) | The caller's detector and default, if any. |

## Returns

`string` \| `null`

The META language, a normalized detection, or null.
