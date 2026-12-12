[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/translations](../index.md) / TranslationRecord

# Interface: TranslationRecord

Defined in: github-wiki-to-md/lib/wiki/translations.ts:15

One translation file: the original's slug, its language, its optional title, its body, and whether it restates a special page.

## Properties

### body

> **body**: `string`

Defined in: github-wiki-to-md/lib/wiki/translations.ts:23

The translated Markdown.

***

### language

> **language**: `string`

Defined in: github-wiki-to-md/lib/wiki/translations.ts:19

The translation's language.

***

### slug

> **slug**: `string`

Defined in: github-wiki-to-md/lib/wiki/translations.ts:17

The original page's slug.

***

### special

> **special**: `boolean`

Defined in: github-wiki-to-md/lib/wiki/translations.ts:25

Whether it restates a special page.

***

### title

> **title**: `string` \| `null`

Defined in: github-wiki-to-md/lib/wiki/translations.ts:21

The translated title, when the file has one.
