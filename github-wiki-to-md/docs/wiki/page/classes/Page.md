[@wikinder/github-wiki](../../../index.md) / [wiki/page](../index.md) / Page

# Class: Page

Defined in: github-wiki-to-md/lib/wiki/page.ts:37

One page: its slug, file name, language, and what it holds.

## Constructors

### Constructor

```ts
new Page(
   host, 
   slug, 
   name, 
   language
): Page;
```

Defined in: github-wiki-to-md/lib/wiki/page.ts:43

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `host` | [`PageHost`](../interfaces/PageHost.md) |
| `slug` | `string` |
| `name` | `string` |
| `language` | `string` \| `null` |

#### Returns

`Page`

## Properties

| Property | Modifier | Type | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="language"></a> `language` | `readonly` | `string` \| `null` | github-wiki-to-md/lib/wiki/page.ts:40 |
| <a id="name"></a> `name` | `readonly` | `string` | github-wiki-to-md/lib/wiki/page.ts:39 |
| <a id="slug"></a> `slug` | `readonly` | `string` | github-wiki-to-md/lib/wiki/page.ts:38 |

## Methods

### getSource()

```ts
getSource(): string;
```

Defined in: github-wiki-to-md/lib/wiki/page.ts:51

The raw GitHub Wiki Markdown, as the wiki holds it.

#### Returns

`string`

***

### toMarkdown()

```ts
toMarkdown(): string;
```

Defined in: github-wiki-to-md/lib/wiki/page.ts:56

The page's front matter (the opening `---` included) and its GFM body.

#### Returns

`string`
