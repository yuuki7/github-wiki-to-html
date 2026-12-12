[**@wikinder/github-wiki**](../../index.md)

***

[@wikinder/github-wiki](../../index.md) / [slugs](../index.md) / isSafeSlug

# Function: isSafeSlug()

> **isSafeSlug**(`slug`): `boolean`

Defined in: github-wiki-to-md/lib/slugs.ts:28

Whether a slug is usable as one path segment.

## Parameters

### slug

`string`

The slug.

## Returns

`boolean`

False for separators, parent references, hidden or empty names, and over-long ones.
