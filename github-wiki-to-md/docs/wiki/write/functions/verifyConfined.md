[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/write](../index.md) / verifyConfined

# Function: verifyConfined()

> **verifyConfined**(`targetDir`, `outputs`): `void`

Defined in: github-wiki-to-md/lib/wiki/write.ts:9

Refuses empty or escaping output paths, checked lexically before any
filesystem write; symlinks inside the tree are not followed or checked.

## Parameters

### targetDir

`string`

### outputs

`ReadonlyMap`\<`string`, `string`\>

## Returns

`void`
