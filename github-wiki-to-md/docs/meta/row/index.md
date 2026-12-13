[@wikinder/github-wiki](../../index.md) / meta/row

# meta/row

The META.md row: its shape, and the table cells it is read from and
written as.

## Interfaces

| Interface | Description |
| ------ | ------ |
| [MetaRow](interfaces/MetaRow.md) | One row of META.md: a page or old name, with author, dates, language and redirect target. |

## Variables

| Variable | Description |
| ------ | ------ |
| [META\_HEADERS](variables/META_HEADERS.md) | What the sync needs from the wiki: history queries, page text and build settings. |
| [metaTableHeader](variables/metaTableHeader.md) | - |

## Functions

| Function | Description |
| ------ | ------ |
| [escapeCell](functions/escapeCell.md) | Escapes a value for one META.md table cell. |
| [parseRow](functions/parseRow.md) | Parses one META.md table line. |
| [renderTableLine](functions/renderTableLine.md) | One META.md table line for raw cell values. |
| [splitCells](functions/splitCells.md) | Splits a table line into cells, undressing the backslash escapes. |
