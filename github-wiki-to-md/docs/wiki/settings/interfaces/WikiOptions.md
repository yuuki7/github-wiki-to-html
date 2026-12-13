[@wikinder/github-wiki](../../../index.md) / [wiki/settings](../index.md) / WikiOptions

# Interface: WikiOptions

Defined in: github-wiki-to-md/lib/wiki/settings.ts:10

The build's settings. Every one is optional; the defaults are the site's own conventions.

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="property-defaultlanguage"></a> `defaultLanguage?` | `string` | The language to fall back to when no row or detector names one. | github-wiki-to-md/lib/wiki/settings.ts:26 |
| <a id="property-detectlanguage"></a> `detectLanguage?` | [`LanguageDetector`](../../../language/type-aliases/LanguageDetector.md) | The language detector, or null (the default) for none. | github-wiki-to-md/lib/wiki/settings.ts:23 |
| <a id="property-ignoremeta"></a> `ignoreMeta?` | `boolean` | - | github-wiki-to-md/lib/wiki/settings.ts:17 |
| <a id="property-metapath"></a> `metaPath?` | `string` \| `null` | The wiki's META.md, or null (the default) to read no wiki metadata file. | github-wiki-to-md/lib/wiki/settings.ts:16 |
| <a id="property-prevhead"></a> `prevHead?` | `string` \| `null` | - | github-wiki-to-md/lib/wiki/settings.ts:18 |
| <a id="property-sitelanguage"></a> `siteLanguage?` | `string` \| `null` | - | github-wiki-to-md/lib/wiki/settings.ts:19 |
| <a id="property-supportedlanguages"></a> `supportedLanguages?` | readonly `string`[] | - | github-wiki-to-md/lib/wiki/settings.ts:20 |
| <a id="property-ungeneratedpages"></a> `ungeneratedPages?` | `ReadonlySet`\<`string`\> | Pages to skip as articles, in addition to the platform's special pages. | github-wiki-to-md/lib/wiki/settings.ts:12 |
| <a id="property-unlistedpages"></a> `unlistedPages?` | `ReadonlySet`\<`string`\> | - | github-wiki-to-md/lib/wiki/settings.ts:13 |
