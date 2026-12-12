[@wikinder/github-wiki](../../../index.md) / [wiki/output-host](../index.md) / OutputHost

# Interface: OutputHost

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:10

What rendering a page needs from the wiki, and nothing more.

## Extended by

- [`BuildHost`](../../build/interfaces/BuildHost.md)

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="property-sitelanguage"></a> `siteLanguage` | `string` \| `null` | The site's default language. | github-wiki-to-md/lib/wiki/output-host.ts:22 |
| <a id="property-supportedlanguages"></a> `supportedLanguages` | readonly `string`[] | The languages the site declares. | github-wiki-to-md/lib/wiki/output-host.ts:18 |
| <a id="property-unlistedpages"></a> `unlistedPages` | `ReadonlySet`\<`string`\> | Pages kept out of the home list. | github-wiki-to-md/lib/wiki/output-host.ts:20 |

## Methods

### commitBoundsFor()

```ts
commitBoundsFor(page): CommitBounds;
```

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:16

The commits touching a page.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `page` | `string` |

#### Returns

[`CommitBounds`](../../../history/support/interfaces/CommitBounds.md)

***

### linkIndex()

```ts
linkIndex(): LinkIndex;
```

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:14

The wiki's link index.

#### Returns

[`LinkIndex`](../../../tags/names/interfaces/LinkIndex.md)

***

### textFor()

```ts
textFor(name): string;
```

Defined in: github-wiki-to-md/lib/wiki/output-host.ts:12

A page's text.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

#### Returns

`string`
