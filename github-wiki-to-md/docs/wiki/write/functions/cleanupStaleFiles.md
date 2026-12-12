[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/write](../index.md) / cleanupStaleFiles

# Function: cleanupStaleFiles()

> **cleanupStaleFiles**(`targetDir`, `outputs`): `void`

Defined in: github-wiki-to-md/lib/wiki/write.ts:27

Removes files the build no longer produces: any `.md`, image or `.tmp` file
under the output tree not in the output set. Other files stay, and
directories left empty are removed.

## Parameters

### targetDir

`string`

### outputs

`ReadonlyMap`\<`string`, `string`\>

## Returns

`void`
