[@wikinder/github-wiki](../../index.md) / wiki/redirects

# wiki/redirects

The redirect rows of the export: META.md's, or the rename history's when no
META.md is used.

## Interfaces

| Interface | Description |
| ------ | ------ |
| [RedirectSource](interfaces/RedirectSource.md) | The rows a redirect output needs, and nothing else. |

## Functions

| Function | Description |
| ------ | ------ |
| [redirectRows](functions/redirectRows.md) | The redirect rows: META.md's redirect rows, and -- when no META.md is used -- the old names of the rename history, as rows that are never written. A name claimed twice is dropped with a warning. |
