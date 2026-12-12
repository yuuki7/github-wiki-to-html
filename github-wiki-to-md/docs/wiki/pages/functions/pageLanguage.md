[@wikinder/github-wiki](../../../index.md) / [wiki/pages](../index.md) / pageLanguage

# Function: pageLanguage()

```ts
function pageLanguage(
   history, 
   page, 
   meta, 
   supportedLanguages
): string;
```

Defined in: github-wiki-to-md/lib/wiki/pages.ts:85

The effective language of a page.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `history` | [`History`](../../../history/classes/History.md) | The repository. |
| `page` | `string` | The page file name. |
| `meta` | `ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\> | The META rows. |
| `supportedLanguages` | readonly `string`[] | The site's declared languages. |

## Returns

`string`

The META language, or a normalized detection, English by default.
