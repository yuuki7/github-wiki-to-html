[@wikinder/github-wiki](../../../index.md) / [markdown/math](../index.md) / dollarMath

# Function: dollarMath()

```ts
function dollarMath(content): string | null;
```

Defined in: github-wiki-to-md/lib/markdown/math.ts:23

Content as inline dollar math: trimmed (or the delimiters would not pair),
and with no inner dollar. The content itself is never read or rewritten.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `content` | `string` | The math's content. |

## Returns

`string` \| `null`

The delimited form, or null.
