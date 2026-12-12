[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [meta/row](../index.md) / MetaRow

# Interface: MetaRow

Defined in: github-wiki-to-md/lib/meta/row.ts:7

One row of META.md: a page or old name, with author, dates, language and redirect target.

## Properties

### author

> **author**: `string`

Defined in: github-wiki-to-md/lib/meta/row.ts:13

The author, curated or from git.

***

### creationDate

> **creationDate**: `string`

Defined in: github-wiki-to-md/lib/meta/row.ts:15

ISO creation date.

***

### language

> **language**: `string`

Defined in: github-wiki-to-md/lib/meta/row.ts:19

The language the page had under this name.

***

### modifiedDate

> **modifiedDate**: `string`

Defined in: github-wiki-to-md/lib/meta/row.ts:17

ISO last-modification date.

***

### redirectTo

> **redirectTo**: `string` \| `null`

Defined in: github-wiki-to-md/lib/meta/row.ts:21

The current title this old name redirects to, or null.

***

### slug

> **slug**: `string`

Defined in: github-wiki-to-md/lib/meta/row.ts:9

The row's page name, as a slug.

***

### title

> **title**: `string`

Defined in: github-wiki-to-md/lib/meta/row.ts:11

The title, as a human wrote it.
