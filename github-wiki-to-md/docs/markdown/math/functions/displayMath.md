[@wikinder/github-wiki](../../../index.md) / [markdown/math](../index.md) / displayMath

# Function: displayMath()

```ts
function displayMath(content): string | null;
```

Defined in: github-wiki-to-md/lib/markdown/math.ts:12

A block's content as display math (no inner dollar, non-empty), or null.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `content` | `string` | The block's text. |

## Returns

`string` \| `null`

The $$-delimited form, or null.
