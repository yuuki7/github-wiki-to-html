[**@wikinder/github-wiki**](../../index.md)

***

[@wikinder/github-wiki](../../index.md) / [language](../index.md) / normalizeLanguage

# Function: normalizeLanguage()

> **normalizeLanguage**(`code`, `text?`, `supported?`): `string` \| `null`

Defined in: github-wiki-to-md/lib/language.ts:72

A language code in the site's directory form.

## Parameters

### code

`string` \| `null` \| `undefined`

The code to normalize; nullish when there is none.

### text?

`string` \| `null`

The text that decides a Chinese script.

### supported?

readonly `string`[] = `[]`

The site's declared languages; their region variants collapse.

## Returns

`string` \| `null`

The normalized code, or null when no code was given.
