[@wikinder/github-wiki](../../index.md) / [format](../index.md) / isSafeSlug

# Function: isSafeSlug()

```ts
function isSafeSlug(slug): boolean;
```

Defined in: [github-wiki-to-md/lib/slugs.ts:32](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/slugs.ts#L32)

Whether a slug is usable as one path segment.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `slug` | `string` | The slug. |

## Returns

`boolean`

False for separators, parent references, hidden or empty names, and over-long ones.
