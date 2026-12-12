[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [tags/resolver](../index.md) / LinkResolver

# Class: LinkResolver

Defined in: github-wiki-to-md/lib/tags/resolver.ts:20

## Constructors

### Constructor

> **new LinkResolver**(`linkIndex`, `routes`): `LinkResolver`

Defined in: github-wiki-to-md/lib/tags/resolver.ts:24

#### Parameters

##### linkIndex

[`LinkIndex`](../../names/interfaces/LinkIndex.md) \| `undefined`

##### routes

[`LinkRoutes`](../../names/type-aliases/LinkRoutes.md) \| `undefined`

#### Returns

`LinkResolver`

## Methods

### canonicalFileName()

> **canonicalFileName**(`target`): `string`

Defined in: github-wiki-to-md/lib/tags/resolver.ts:65

A file target canonicalized to the wiki's spelling.

#### Parameters

##### target

`string`

#### Returns

`string`

***

### renderAnchor()

> **renderAnchor**(`ref`): `string`

Defined in: github-wiki-to-md/lib/tags/resolver.ts:73

One wikilink as a Markdown link.

#### Parameters

##### ref

`string`

#### Returns

`string`

***

### renderImage()

> **renderImage**(`ref`): `string`

Defined in: github-wiki-to-md/lib/tags/resolver.ts:79

One wikilink as a Markdown image.

#### Parameters

##### ref

`string`

#### Returns

`string`

***

### resolveLinkTarget()

> **resolveLinkTarget**(`target`): `string`

Defined in: github-wiki-to-md/lib/tags/resolver.ts:43

A target canonicalized to the wiki's spelling and routed.

#### Parameters

##### target

`string`

#### Returns

`string`

***

### splitRef()

> **splitRef**(`ref`): \[`string`, `string`\]

Defined in: github-wiki-to-md/lib/tags/resolver.ts:30

A wikilink's resolved target and display text.

#### Parameters

##### ref

`string`

#### Returns

\[`string`, `string`\]
