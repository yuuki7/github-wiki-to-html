[@wikinder/github-wiki](../../../index.md) / [meta/redirects](../index.md) / pruneCollidingAliases

# Function: pruneCollidingAliases()

```ts
function pruneCollidingAliases(
   rows, 
   pages, 
   ungeneratedPages
): void;
```

Defined in: github-wiki-to-md/lib/meta/redirects.ts:151

Drops redirect rows that would shadow a page or point at themselves.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `rows` | `Map`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\> |
| `pages` | readonly `string`[] |
| `ungeneratedPages` | `ReadonlySet`\<`string`\> |

## Returns

`void`
