[@wikinder/github-wiki](../../../index.md) / [history/support](../index.md) / warnUnlinkedRename

# Function: warnUnlinkedRename()

```ts
function warnUnlinkedRename(plain, marked): void;
```

Defined in: github-wiki-to-md/lib/history/support.ts:62

Warns when a commit deletes and adds .md files no rename could link.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `plain` | readonly (readonly \[`string`, `string` \| `null`\])[] |
| `marked` | `ReadonlySet`\<`string`\> |

## Returns

`void`
