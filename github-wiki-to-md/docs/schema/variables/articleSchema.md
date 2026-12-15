[@wikinder/github-wiki](../../index.md) / [schema](../index.md) / articleSchema

# Variable: articleSchema

```ts
const articleSchema: ZodObject<{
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
}, $strict>;
```

Defined in: [github-wiki-to-md/lib/schema.ts:39](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/schema.ts#L39)

The front matter of one article.
