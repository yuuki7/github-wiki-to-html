[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/outputs](../index.md) / translatedOutput

# Function: translatedOutput()

> **translatedOutput**(`host`, `record`, `original`, `meta`, `routes?`): `string`

Defined in: github-wiki-to-md/lib/wiki/outputs.ts:122

A translated article: the original's metadata, the translation's title, its links in its language.

## Parameters

### host

[`OutputHost`](../interfaces/OutputHost.md)

### record

[`TranslationRecord`](../../translations/interfaces/TranslationRecord.md)

### original

[`OriginalPage`](../../pages/interfaces/OriginalPage.md) \| `undefined`

### meta

`ReadonlyMap`\<`string`, [`MetaRow`](../../../meta/interfaces/MetaRow.md)\>

### routes?

[`LinkRoutes`](../../../tags/type-aliases/LinkRoutes.md)

## Returns

`string`
