[@wikinder/github-wiki](../../index.md) / [slugs](../index.md) / isSafeSlug

# Function: isSafeSlug()

```ts
function isSafeSlug(slug): boolean;
```

Defined in: github-wiki-to-md/lib/slugs.ts:28

Whether a slug is usable as one path segment.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `slug` | `string` | The slug. |

## Returns

`boolean`

False for separators, parent references, hidden or empty names, and over-long ones.
