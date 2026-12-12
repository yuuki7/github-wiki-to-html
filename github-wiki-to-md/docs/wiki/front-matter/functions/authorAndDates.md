[@wikinder/github-wiki](../../../index.md) / [wiki/front-matter](../index.md) / authorAndDates

# Function: authorAndDates()

```ts
function authorAndDates(
   host, 
   page, 
   slug, 
   row
): {
  author: string;
  creationDate: string;
  modifiedDate: string;
};
```

Defined in: github-wiki-to-md/lib/wiki/front-matter.ts:55

A page's author and dates: its META row, or git history; with neither, the build fails.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `host` | [`OutputHost`](../../output-host/interfaces/OutputHost.md) |
| `page` | `string` |
| `slug` | `string` |
| `row` | [`MetaRow`](../../../meta/row/interfaces/MetaRow.md) \| `undefined` |

## Returns

```ts
{
  author: string;
  creationDate: string;
  modifiedDate: string;
}
```

| Name | Type | Defined in |
| ------ | ------ | ------ |
| `author` | `string` | github-wiki-to-md/lib/wiki/front-matter.ts:60 |
| `creationDate` | `string` | github-wiki-to-md/lib/wiki/front-matter.ts:60 |
| `modifiedDate` | `string` | github-wiki-to-md/lib/wiki/front-matter.ts:60 |
