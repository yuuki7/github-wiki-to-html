# TODO

- Improve the UI/UX.
- Optimize the test suites.
    - Discuss what to do about the surviving mutants from the full-scope Stryker run.
- Narrow the client boundary: the article currently crosses it as children of the client frame, so its rendered tree is serialized into the RSC payload as well as the HTML. An island layout (the frame's interactive parts as siblings of the content, not its wrapper) would shrink the payload.
- Refactor the codebase as a whole.
    - Finish moving the view-model types out of the components into lib (PR #6, final review, item 13).
- Reconsider fumadocs and similar frameworks as the site's foundation.
- Set up CI/CD that deploys the test wiki (to GitHub Pages or similar) on a regular schedule.
- Explain the codebase to yuuki from the ground up, until he understands it thoroughly.
- Implement the strongest AI, with the harness kept separable so it can become a project of its own; adopt a monorepo management tool when the project actually splits.
