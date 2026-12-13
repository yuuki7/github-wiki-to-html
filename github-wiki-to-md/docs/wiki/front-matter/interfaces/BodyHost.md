[@wikinder/github-wiki](../../../index.md) / [wiki/front-matter](../index.md) / BodyHost

# Interface: BodyHost

Defined in: github-wiki-to-md/lib/wiki/front-matter.ts:51

What a body render reads from the wiki.

## Extended by

- [`PageHost`](../../page/interfaces/PageHost.md)

## Methods

### getLinkIndex()

```ts
getLinkIndex(): LinkIndex;
```

Defined in: github-wiki-to-md/lib/wiki/front-matter.ts:56

The link index.

#### Returns

[`LinkIndex`](../../../markdown/names/interfaces/LinkIndex.md)

***

### getText()

```ts
getText(name): string;
```

Defined in: github-wiki-to-md/lib/wiki/front-matter.ts:53

A page's text.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`string`
