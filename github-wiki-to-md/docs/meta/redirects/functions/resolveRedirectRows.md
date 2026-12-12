[@wikinder/github-wiki](../../../index.md) / [meta/redirects](../index.md) / resolveRedirectRows

# Function: resolveRedirectRows()

```ts
function resolveRedirectRows(rows): void;
```

Defined in: github-wiki-to-md/lib/meta/redirects.ts:108

Flattens every redirect row onto the article it ultimately names.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `rows` | `Map`\<`string`, [`MetaRow`](../../row/interfaces/MetaRow.md)\> | The rows to rewrite in place. |

## Returns

`void`
