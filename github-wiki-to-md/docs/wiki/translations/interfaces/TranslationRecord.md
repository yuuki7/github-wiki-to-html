[@wikinder/github-wiki](../../../index.md) / [wiki/translations](../index.md) / TranslationRecord

# Interface: TranslationRecord

Defined in: github-wiki-to-md/lib/wiki/translations.ts:15

One translation file: the original's slug, its language, its optional title, its body, and whether it restates a special page.

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="property-body"></a> `body` | `string` | The translated Markdown. | github-wiki-to-md/lib/wiki/translations.ts:23 |
| <a id="property-language"></a> `language` | `string` | The translation's language. | github-wiki-to-md/lib/wiki/translations.ts:19 |
| <a id="property-slug"></a> `slug` | `string` | The original page's slug. | github-wiki-to-md/lib/wiki/translations.ts:17 |
| <a id="property-special"></a> `special` | `boolean` | Whether it restates a special page. | github-wiki-to-md/lib/wiki/translations.ts:25 |
| <a id="property-title"></a> `title` | `string` \| `null` | The translated title, when the file has one. | github-wiki-to-md/lib/wiki/translations.ts:21 |
