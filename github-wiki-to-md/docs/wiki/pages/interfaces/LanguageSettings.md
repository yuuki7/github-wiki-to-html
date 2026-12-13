[@wikinder/github-wiki](../../../index.md) / [wiki/pages](../index.md) / LanguageSettings

# Interface: LanguageSettings

Defined in: github-wiki-to-md/lib/wiki/pages.ts:79

The language fallbacks a caller may supply: a detector, and a default.

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="property-default"></a> `default?` | `string` \| `null` | The language to fall back to when nothing else names one. | github-wiki-to-md/lib/wiki/pages.ts:84 |
| <a id="property-detect"></a> `detect?` | \| [`LanguageDetector`](../../../language/type-aliases/LanguageDetector.md) \| `null` | The language detector, when the caller has one. | github-wiki-to-md/lib/wiki/pages.ts:81 |
