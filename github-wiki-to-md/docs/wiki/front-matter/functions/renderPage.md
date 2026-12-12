[**@wikinder/github-wiki**](../../../index.md)

***

[@wikinder/github-wiki](../../../index.md) / [wiki/front-matter](../index.md) / renderPage

# Function: renderPage()

> **renderPage**(`host`, `name`, `routes?`): `string`

Defined in: github-wiki-to-md/lib/wiki/front-matter.ts:42

One page's body as GFM.

## Parameters

### host

[`OutputHost`](../../output-host/interfaces/OutputHost.md)

The wiki it is read from.

### name

`string`

The page file name.

### routes?

[`LinkRoutes`](../../../tags/names/type-aliases/LinkRoutes.md)

The link routes of the language rendered.

## Returns

`string`

The rendered Markdown.
