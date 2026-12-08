# TODO

- Replace the hand-written CodeCopy with Expressive Code's copy module (plugin-frames), and move the Expressive Code options out of `md-to-html/lib/pipeline/markdown.ts` into their own config file.
- Unit-test the judgements that remain inside useFloatingWindow (PR #6, final review, item 9).
- Finish moving the view-model types out of the components into lib (PR #6, final review, item 13).
- Adopt Turborepo or Nx as the build's task runner.
- Replace WebLLM with Transformers.js.
- Adopt XState for the frame and AI window state machines.
- Adopt Tailwind, as part of the UI/UX redesign.
- Improve the UI/UX.
- Discuss what to do about the surviving mutants from the full-scope Stryker run.
- Optimize the test suites.
- Refactor the codebase as a whole, beyond the individual replacements listed here.
- Reconsider fumadocs and similar frameworks as the site's foundation.
- Deploy the test wiki (to GitHub Pages or similar) once the UI/UX has matured.
- Explain the codebase to yuuki from the ground up, until he understands it thoroughly.
- Implement the strongest AI, with the harness kept separable so it can become a project of its own; adopt a monorepo management tool when the project actually splits.
