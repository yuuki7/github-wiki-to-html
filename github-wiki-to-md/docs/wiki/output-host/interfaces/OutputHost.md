[@wikinder/github-wiki](../../../index.md) / [wiki/output-host](../index.md) / OutputHost

# Interface: OutputHost

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:10

What rendering a page needs from the wiki, and nothing more.

## Extended by

- [`BuildHost`](../../build/interfaces/BuildHost.md)

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="property-sitelanguage"></a> `siteLanguage` | `string` \| `null` | The site's default language. | github-wiki-to-md/lib/wiki/output-host.ts:27 |
| <a id="property-supportedlanguages"></a> `supportedLanguages` | readonly `string`[] | The languages the site declares. | github-wiki-to-md/lib/wiki/output-host.ts:21 |
| <a id="property-unlistedpages"></a> `unlistedPages` | `ReadonlySet`\<`string`\> | Pages kept out of the home list. | github-wiki-to-md/lib/wiki/output-host.ts:24 |

## Methods

### getCommitBounds()

```ts
getCommitBounds(page): CommitBounds;
```

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:18

The commits touching a page.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `page` | `string` |

#### Returns

[`CommitBounds`](../../../git/support/interfaces/CommitBounds.md)

***

### getLinkIndex()

```ts
getLinkIndex(): LinkIndex;
```

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:15

The wiki's link index.

#### Returns

[`LinkIndex`](../../../markdown/names/interfaces/LinkIndex.md)

***

### getText()

```ts
getText(name): string;
```

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:12

A page's text.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`string`
