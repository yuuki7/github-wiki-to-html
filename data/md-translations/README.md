# Translations

Translated pages live here as data, one directory per language:

```
data/md-translations/<language>/<Slug>.md
```

- `<language>` is one of the site's languages, as listed in `languages` in `site.json`.
- `<Slug>` is the slug of the original page, unchanged. `Home.md` and `_Footer.md` translate the special pages.
- The original Home and footer belong to the site's default language, named by `language` in `site.json`. Their files here are translations into the other languages.
- The body is GFM, translated from the page in `data/md/` (not from the wiki source). Internal Markdown page links are re-routed to the translation's language when the page is built: a link points at the same-language version of its target when one exists, and at the original otherwise. Raw HTML anchors are not re-routed, and there are no wikilinks to resolve: the converted page has none.
- A file may start with a YAML front matter block. The only key `bin/github-wiki-to-md.ts` reads is `title`, the page's title in the translated language:

  ```markdown
  ---
  title: Über uns
  ---

  Body text…
  ```

- Author and dates are taken from the original page, not from the translation file.
- On the site, a translation page is marked as a translation. It shows a notice at the top, with a link to the original page.
- The build fails when a translation's language is not supported, when no original page has its slug, or when the translation is in the original page's own language.

`bin/github-wiki-to-md.ts` reads this directory on every build. Nothing here is generated; files are added and edited by hand (or by a translating agent).
