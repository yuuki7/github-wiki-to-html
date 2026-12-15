[@wikinder/github-wiki](../../index.md) / [index](../index.md) / WikiMetaRow

# Interface: WikiMetaRow

Defined in: [github-wiki-to-md/lib/meta/row.ts:19](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L19)

One row of META.md: a page or old name, with author, dates, language and redirect target.

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="property-author"></a> `author` | `string` | The author, curated or from git. | [github-wiki-to-md/lib/meta/row.ts:27](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L27) |
| <a id="property-creationdate"></a> `creationDate` | `string` | ISO creation date. | [github-wiki-to-md/lib/meta/row.ts:30](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L30) |
| <a id="property-label"></a> `label` | `string` | The page's label: an editor's word, or empty. Only unlisted and unpublished act. | [github-wiki-to-md/lib/meta/row.ts:42](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L42) |
| <a id="property-language"></a> `language` | `string` | The language the page had under this name. | [github-wiki-to-md/lib/meta/row.ts:36](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L36) |
| <a id="property-modifieddate"></a> `modifiedDate` | `string` | ISO last-modification date. | [github-wiki-to-md/lib/meta/row.ts:33](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L33) |
| <a id="property-redirectto"></a> `redirectTo` | `string` \| `null` | The current title this old name redirects to, or null. | [github-wiki-to-md/lib/meta/row.ts:39](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L39) |
| <a id="property-slug"></a> `slug` | `string` | The row's page name, as a slug. | [github-wiki-to-md/lib/meta/row.ts:21](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L21) |
| <a id="property-title"></a> `title` | `string` | The title, as a human wrote it. | [github-wiki-to-md/lib/meta/row.ts:24](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L24) |
