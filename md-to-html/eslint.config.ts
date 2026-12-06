// ESLint flat config: TypeScript's recommended rules and the
// React Hooks rules over the site's TypeScript. The hooks rules
// are the point of the setup — rules-of-hooks is a correctness
// check, and exhaustive-deps keeps every effect's and callback's
// dependency array honest by machine instead of by review.
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";

export default tseslint.config(
  {
    ignores: ["out/**", ".next/**", "public/**", "next-env.d.ts"],
  },
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // A leading underscore marks a binding taken only to
      // omit it (the rest-sibling destructure in the schema
      // tests) or to leave a parameter's place visibly held.
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          varsIgnorePattern: "^_",
          argsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
    },
  },
);
