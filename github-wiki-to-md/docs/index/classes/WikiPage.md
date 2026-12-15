[@wikinder/github-wiki](../../index.md) / [index](../index.md) / WikiPage

# Class: WikiPage

Defined in: [github-wiki-to-md/lib/page.ts:31](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/page.ts#L31)

One page: its slug, file name, language, and what it holds.

## Properties

| Property | Modifier | Type | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="language"></a> `language` | `readonly` | `string` \| `null` | [github-wiki-to-md/lib/page.ts:34](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/page.ts#L34) |
| <a id="name"></a> `name` | `readonly` | `string` | [github-wiki-to-md/lib/page.ts:33](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/page.ts#L33) |
| <a id="slug"></a> `slug` | `readonly` | `string` | [github-wiki-to-md/lib/page.ts:32](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/page.ts#L32) |

## Methods

### getSource()

```ts
getSource(): string;
```

Defined in: [github-wiki-to-md/lib/page.ts:51](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/page.ts#L51)

The raw GitHub Wiki Markdown, as the wiki holds it.

#### Returns

`string`

***

### isSpecial()

```ts
isSpecial(): boolean;
```

Defined in: [github-wiki-to-md/lib/page.ts:46](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/page.ts#L46)

Whether this page is treated as a special page.

#### Returns

`boolean`

***

### toMarkdown()

```ts
toMarkdown(): string;
```

Defined in: [github-wiki-to-md/lib/page.ts:56](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/page.ts#L56)

The GFM body, internal links routed for the page's language.

#### Returns

`string`

***

### toYamlMarkdown()

```ts
toYamlMarkdown(): string;
```

Defined in: [github-wiki-to-md/lib/page.ts:65](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/page.ts#L65)

The YAML front matter and the GFM body. Unlike toMarkdown, this reads the
git history for the dates, and refuses a page that is not committed.

#### Returns

`string`

The page as the site reads documents.
