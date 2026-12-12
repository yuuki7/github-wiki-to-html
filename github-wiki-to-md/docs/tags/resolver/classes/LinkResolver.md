[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [tags/resolver](../index.md) / LinkResolver

# Class: LinkResolver

Defined in: github-wiki-to-md/lib/tags/resolver.ts:25

Resolves wikilinks against the wiki's name index and the rendered language's routes, either of
which may be absent (no canonicalization, no language prefix). Carried as one object instead of
threading the pair through every step.

## Constructors

### Constructor

> **new LinkResolver**(`linkIndex`, `routes`): `LinkResolver`

Defined in: github-wiki-to-md/lib/tags/resolver.ts:29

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

Defined in: github-wiki-to-md/lib/tags/resolver.ts:70

A file target canonicalized to the wiki's spelling.

#### Parameters

##### target

`string`

#### Returns

`string`

***

### renderAnchor()

> **renderAnchor**(`ref`): `string`

Defined in: github-wiki-to-md/lib/tags/resolver.ts:78

One wikilink as a Markdown link.

#### Parameters

##### ref

`string`

#### Returns

`string`

***

### renderImage()

> **renderImage**(`ref`): `string`

Defined in: github-wiki-to-md/lib/tags/resolver.ts:84

One wikilink as a Markdown image.

#### Parameters

##### ref

`string`

#### Returns

`string`

***

### resolveLinkTarget()

> **resolveLinkTarget**(`target`): `string`

Defined in: github-wiki-to-md/lib/tags/resolver.ts:48

A target canonicalized to the wiki's spelling and routed.

#### Parameters

##### target

`string`

#### Returns

`string`

***

### splitRef()

> **splitRef**(`ref`): \[`string`, `string`\]

Defined in: github-wiki-to-md/lib/tags/resolver.ts:35

A wikilink's resolved target and display text.

#### Parameters

##### ref

`string`

#### Returns

\[`string`, `string`\]
