[@wikinder/github-wiki](../../../index.md) / [wiki/special](../index.md) / isSpecialPage

# Function: isSpecialPage()

```ts
function isSpecialPage(slug): slug is "Home" | "_Header" | "_Footer" | "_Sidebar";
```

Defined in: github-wiki-to-md/lib/wiki/special.ts:18

Whether a slug names a special page.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `slug` | `string` | The page slug. |

## Returns

slug is "Home" \| "\_Header" \| "\_Footer" \| "\_Sidebar"

True for Home, _Header, _Footer or _Sidebar.
