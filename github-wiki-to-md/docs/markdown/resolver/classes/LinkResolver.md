[@wikinder/github-wiki](../../../index.md) / [markdown/resolver](../index.md) / LinkResolver

# Class: LinkResolver

Defined in: github-wiki-to-md/lib/markdown/resolver.ts:25

Resolves wikilinks against the wiki's name index and the rendered language's routes, either of
which may be absent (no canonicalization, no language prefix). Carried as one object instead of
threading the pair through every step.

## Constructors

### Constructor

```ts
new LinkResolver(getLinkIndex, routes): LinkResolver;
```

Defined in: github-wiki-to-md/lib/markdown/resolver.ts:29

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `getLinkIndex` | [`LinkIndex`](../../names/interfaces/LinkIndex.md) \| `undefined` |
| `routes` | [`LinkRoutes`](../../names/type-aliases/LinkRoutes.md) \| `undefined` |

#### Returns

`LinkResolver`

## Methods

### canonicalFileName()

```ts
canonicalFileName(target): string;
```

Defined in: github-wiki-to-md/lib/markdown/resolver.ts:78

A file target canonicalized to the wiki's spelling.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `target` | `string` |

#### Returns

`string`

***

### renderAnchor()

```ts
renderAnchor(ref): string;
```

Defined in: github-wiki-to-md/lib/markdown/resolver.ts:86

One wikilink as a Markdown link.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `string` |

#### Returns

`string`

***

### renderImage()

```ts
renderImage(ref): string;
```

Defined in: github-wiki-to-md/lib/markdown/resolver.ts:92

One wikilink as a Markdown image.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `string` |

#### Returns

`string`

***

### resolveLinkTarget()

```ts
resolveLinkTarget(target): string;
```

Defined in: github-wiki-to-md/lib/markdown/resolver.ts:48

A target canonicalized to the wiki's spelling and routed.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `target` | `string` |

#### Returns

`string`

***

### splitRef()

```ts
splitRef(ref): [string, string];
```

Defined in: github-wiki-to-md/lib/markdown/resolver.ts:35

A wikilink's resolved target and display text.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `string` |

#### Returns

\[`string`, `string`\]
