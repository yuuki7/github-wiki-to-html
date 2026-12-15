[@wikinder/github-wiki](../../index.md) / [schema](../index.md) / specialSchema

# Variable: specialSchema

```ts
const specialSchema: ZodObject<{
  label: ZodOptional<ZodEnum<{
     unlisted: "unlisted";
     unpublished: "unpublished";
  }>>;
  language: ZodOptional<ZodString>;
  slug: ZodString;
  title: ZodString;
  type: ZodLiteral<"special">;
}, $strict>;
```

Defined in: [github-wiki-to-md/lib/schema.ts:74](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/schema.ts#L74)

The front matter of one special page.
