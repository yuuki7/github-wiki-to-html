[@wikinder/github-wiki](../../index.md) / [schema](../index.md) / pageSchema

# Variable: pageSchema

```ts
const pageSchema: ZodDiscriminatedUnion<[ZodObject<{
  author: ZodString;
  creation_date: ZodPipe<ZodUnion<readonly [ZodISODateTime, ZodDate]>, ZodTransform<string, string | Date>>;
  label: ZodOptional<ZodEnum<{
     unlisted: "unlisted";
     unpublished: "unpublished";
  }>>;
  language: ZodOptional<ZodString>;
  listed: ZodOptional<ZodDefault<ZodBoolean>>;
  modified_date: ZodPipe<ZodUnion<readonly [ZodISODateTime, ZodDate]>, ZodTransform<string, string | Date>>;
  original_language: ZodOptional<ZodString>;
  slug: ZodString;
  title: ZodString;
  translation: ZodOptional<ZodDefault<ZodBoolean>>;
  type: ZodLiteral<"article">;
}, $strict>, ZodObject<{
  label: ZodOptional<ZodEnum<{
     unlisted: "unlisted";
     unpublished: "unpublished";
  }>>;
  language: ZodString;
  slug: ZodString;
  target_slug: ZodString;
  title: ZodString;
  type: ZodLiteral<"redirect">;
}, $strict>, ZodObject<{
  label: ZodOptional<ZodEnum<{
     unlisted: "unlisted";
     unpublished: "unpublished";
  }>>;
  language: ZodOptional<ZodString>;
  slug: ZodString;
  title: ZodString;
  type: ZodLiteral<"special">;
}, $strict>], "type">;
```

Defined in: [github-wiki-to-md/lib/schema.ts:88](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/schema.ts#L88)

The front matter of one content file, by page type.
