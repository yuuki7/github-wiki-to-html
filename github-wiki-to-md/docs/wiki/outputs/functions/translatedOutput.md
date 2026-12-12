[@wikinder/github-wiki](../../../index.md) / [wiki/outputs](../index.md) / translatedOutput

# Function: translatedOutput()

```ts
function translatedOutput(
   host, 
   record, 
   original, 
   meta, 
   routes?
): string;
```

Defined in: github-wiki-to-md/lib/wiki/outputs.ts:124

A translated article's output.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `host` | [`OutputHost`](../../output-host/interfaces/OutputHost.md) | The wiki. |
| `record` | [`TranslationRecord`](../../translations/interfaces/TranslationRecord.md) | The translation. |
| `original` | [`OriginalPage`](../../pages/interfaces/OriginalPage.md) \| `undefined` | The page it translates, by slug. |
| `meta` | `ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\> | The META rows. |
| `routes?` | [`LinkRoutes`](../../../tags/names/type-aliases/LinkRoutes.md) | The language's link routes. |

## Returns

`string`

Front matter, then the rendered body.
