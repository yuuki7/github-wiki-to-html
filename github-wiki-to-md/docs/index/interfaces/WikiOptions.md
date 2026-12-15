[@wikinder/github-wiki](../../index.md) / [index](../index.md) / WikiOptions

# Interface: WikiOptions

Defined in: [github-wiki-to-md/lib/options.ts:17](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/options.ts#L17)

The build's settings. Every one is optional; the defaults are the
opt-in ones -- no metadata file, no site language, no detector -- and
the export stands on those alone.

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="property-ignoremeta"></a> `ignoreMeta?` | `boolean` | Disregard the committed metadata file and derive the rows from git history. The file is then an ordinary page in the export, and its labels do not take effect; writing still rewrites it. | [github-wiki-to-md/lib/options.ts:31](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/options.ts#L31) |
| <a id="property-languagedetector"></a> `languageDetector?` | \| [`WikiLanguageDetector`](../type-aliases/WikiLanguageDetector.md) \| `null` | The language detector, or null (the default) for none. It is asked for a page no META row names a language for, before the site language is fallen back to. | [github-wiki-to-md/lib/options.ts:48](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/options.ts#L48) |
| <a id="property-metafile"></a> `metaFile?` | `string` \| `null` | The wiki's metadata file (META.md by convention, any `.md` name in the wiki root), or null (the default) to read no metadata file. Without one there are no labels: `unlisted` and `unpublished` live in the table, so neither can take effect. | [github-wiki-to-md/lib/options.ts:24](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/options.ts#L24) |
| <a id="property-prevhead"></a> `prevHead?` | `string` \| `null` | The wiki HEAD of the previous build, for an incremental META sync. | [github-wiki-to-md/lib/options.ts:34](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/options.ts#L34) |
| <a id="property-sitelanguage"></a> `siteLanguage?` | `string` \| `null` | The site's default language: a special page's language, and the fallback for a page nothing else names one for. An unusable value becomes "und". | [github-wiki-to-md/lib/options.ts:41](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/options.ts#L41) |
