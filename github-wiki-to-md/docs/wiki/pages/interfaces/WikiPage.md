[@wikinder/github-wiki](../../../index.md) / [wiki/pages](../index.md) / WikiPage

# Interface: WikiPage

Defined in: github-wiki-to-md/lib/wiki/pages.ts:15

One page of the wiki, as a reader sees it.

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="property-language"></a> `language` | `string` | The language its text is in. | github-wiki-to-md/lib/wiki/pages.ts:23 |
| <a id="property-name"></a> `name` | `string` | Its file name, `.md` included. | github-wiki-to-md/lib/wiki/pages.ts:20 |
| <a id="property-slug"></a> `slug` | `string` | Its slug: the file name without `.md`. | github-wiki-to-md/lib/wiki/pages.ts:17 |

## Methods

### toMarkdown()

```ts
toMarkdown(): string;
```

Defined in: github-wiki-to-md/lib/wiki/pages.ts:26

Its text as GFM, internal links routed for its language.

#### Returns

`string`
