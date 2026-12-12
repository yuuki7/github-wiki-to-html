[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/outputs](../index.md) / translatedSpecialOutput

# Function: translatedSpecialOutput()

> **translatedSpecialOutput**(`host`, `record`, `routes?`): `string`

Defined in: github-wiki-to-md/lib/wiki/outputs.ts:91

A translated special page's output.

## Parameters

### host

[`OutputHost`](../../output-host/interfaces/OutputHost.md)

The wiki.

### record

[`TranslationRecord`](../../translations/interfaces/TranslationRecord.md)

The translation.

### routes?

[`LinkRoutes`](../../../tags/names/type-aliases/LinkRoutes.md)

The language's link routes.

## Returns

`string`

Front matter, then the rendered body.
