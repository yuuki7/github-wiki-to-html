[@wikinder/github-wiki](../../index.md) / [index](../index.md) / WikiMetaRow

# Interface: WikiMetaRow

Defined in: [github-wiki-to-md/lib/meta/row.ts:15](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L15)

One row of META.md: a page or old name, with author, dates, language and redirect target.

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="property-author"></a> `author` | `string` | The author, curated or from git. | [github-wiki-to-md/lib/meta/row.ts:23](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L23) |
| <a id="property-creationdate"></a> `creationDate` | `string` | ISO creation date. | [github-wiki-to-md/lib/meta/row.ts:26](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L26) |
| <a id="property-label"></a> `label` | [`WikiLabel`](../type-aliases/WikiLabel.md) | The page's label: unlisted, unpublished, or none. | [github-wiki-to-md/lib/meta/row.ts:38](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L38) |
| <a id="property-language"></a> `language` | `string` | The language the page had under this name. | [github-wiki-to-md/lib/meta/row.ts:32](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L32) |
| <a id="property-modifieddate"></a> `modifiedDate` | `string` | ISO last-modification date. | [github-wiki-to-md/lib/meta/row.ts:29](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L29) |
| <a id="property-redirectto"></a> `redirectTo` | `string` \| `null` | The current title this old name redirects to, or null. | [github-wiki-to-md/lib/meta/row.ts:35](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L35) |
| <a id="property-slug"></a> `slug` | `string` | The row's page name, as a slug. | [github-wiki-to-md/lib/meta/row.ts:17](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L17) |
| <a id="property-title"></a> `title` | `string` | The title, as a human wrote it. | [github-wiki-to-md/lib/meta/row.ts:20](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L20) |
