[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/pages](../index.md) / collectPages

# Function: collectPages()

> **collectPages**(`history`, `ungeneratedPages`): `string`[]

Defined in: github-wiki-to-md/lib/wiki/pages.ts:51

/**
 * The pages this build generates.
 *

## Parameters

### history

[`History`](../../../history/classes/History.md)

The repository.
 *

### ungeneratedPages

`ReadonlySet`\<`string`\>

Pages never emitted as articles.
 *

## Returns

`string`[]

Sorted root Markdown page names with safe slugs.
