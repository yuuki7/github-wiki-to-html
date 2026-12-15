# @wikinder/github-wiki

## Modules

| Module | Description |
| ------ | ------ |
| [format](format/index.md) | The interchange format's vocabulary: language codes and page slugs, as the writer and every reader must spell them. Separate from the package root so a reader does not load the git and filesystem side. |
| [index](index/index.md) | The Wiki class: the Wikinder GitHub Wiki, opened from its repository, pages read one at a time, the export composed on top. |
| [schema](schema/index.md) | The front matter of one content file, as the GFM export writes it, by page type. The one source of truth for the shapes: the site's types are inferred from it, so a field cannot exist here and be forgotten there. |
