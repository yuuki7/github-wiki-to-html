[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/front-matter](../index.md) / authorAndDates

# Function: authorAndDates()

> **authorAndDates**(`host`, `page`, `slug`, `row`): `object`

Defined in: github-wiki-to-md/lib/wiki/front-matter.ts:55

A page's author and dates: its META row, or git history; with neither, the build fails.

## Parameters

### host

[`OutputHost`](../../output-host/interfaces/OutputHost.md)

### page

`string`

### slug

`string`

### row

[`MetaRow`](../../../meta/row/interfaces/MetaRow.md) \| `undefined`

## Returns

`object`

### author

> **author**: `string`

### creationDate

> **creationDate**: `string`

### modifiedDate

> **modifiedDate**: `string`
