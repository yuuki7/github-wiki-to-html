[@wikinder/github-wiki](../../../index.md) / [meta/row](../index.md) / MetaRow

# Interface: MetaRow

Defined in: github-wiki-to-md/lib/meta/row.ts:10

One row of META.md: a page or old name, with author, dates, language and redirect target.

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="property-author"></a> `author` | `string` | The author, curated or from git. | github-wiki-to-md/lib/meta/row.ts:16 |
| <a id="property-creationdate"></a> `creationDate` | `string` | ISO creation date. | github-wiki-to-md/lib/meta/row.ts:18 |
| <a id="property-language"></a> `language` | `string` | The language the page had under this name. | github-wiki-to-md/lib/meta/row.ts:22 |
| <a id="property-modifieddate"></a> `modifiedDate` | `string` | ISO last-modification date. | github-wiki-to-md/lib/meta/row.ts:20 |
| <a id="property-redirectto"></a> `redirectTo` | `string` \| `null` | The current title this old name redirects to, or null. | github-wiki-to-md/lib/meta/row.ts:24 |
| <a id="property-slug"></a> `slug` | `string` | The row's page name, as a slug. | github-wiki-to-md/lib/meta/row.ts:12 |
| <a id="property-title"></a> `title` | `string` | The title, as a human wrote it. | github-wiki-to-md/lib/meta/row.ts:14 |
