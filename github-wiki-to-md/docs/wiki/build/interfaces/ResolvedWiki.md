[@wikinder/github-wiki](../../../index.md) / [wiki/build](../index.md) / ResolvedWiki

# Interface: ResolvedWiki

Defined in: github-wiki-to-md/lib/wiki/build.ts:122

What one build resolves before it renders anything: pages, metadata, languages and link routes.

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="property-languages"></a> `languages` | `string`[] | The languages with output. | github-wiki-to-md/lib/wiki/build.ts:130 |
| <a id="property-meta"></a> `meta` | `Map`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\> | The rows of META.md, synced from the history. | github-wiki-to-md/lib/wiki/build.ts:124 |
| <a id="property-originals"></a> `originals` | `Map`\<`string`, [`OriginalPage`](../../pages/interfaces/OriginalPage.md)\> | The original pages, by slug. | github-wiki-to-md/lib/wiki/build.ts:127 |
| <a id="property-redirects"></a> `redirects` | `Map`\<`string`, [`MetaRow`](../../../meta/row/interfaces/MetaRow.md)\> | The redirect rows: META.md's, or (with no META.md) read from the rename history. | github-wiki-to-md/lib/wiki/build.ts:139 |
| <a id="property-rootnames"></a> `rootNames` | `Set`\<`string`\> | The root file names: what the wiki holds. | github-wiki-to-md/lib/wiki/build.ts:136 |
| <a id="property-routes"></a> `routes` | `Map`\<`string`, [`LinkRoutes`](../../../markdown/names/type-aliases/LinkRoutes.md)\> | The link routes of each language. | github-wiki-to-md/lib/wiki/build.ts:133 |
