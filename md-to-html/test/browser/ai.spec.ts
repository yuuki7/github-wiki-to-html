import { expect, test, type Page } from "@playwright/test";

// The assistant's answer path, against a fixture engine.
// In production the engine is WebLLM, loaded from a CDN,
// running a model on the reader's GPU: none of that can
// stand in a formal test, and none of it is the site's own
// behaviour. What is the site's — asking the engine with
// the article as its system message, streaming the reply
// into the conversation, mirroring the exchange, and
// saying so when the engine cannot run — is pinned here
// with the library's module replaced by a fixture that
// answers canned words and records what it was asked.

const LIBRARY_URL =
  "https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.88/+esm";

const fixtureLibrary = (createEngine: string): string => `
export async function hasModelInCache() { return true; }
export async function deleteModelAllInfoInCache() {}
export async function CreateMLCEngine(modelId, options) {
  window.__aiFixture = { modelId };
  ${createEngine}
}
`;

const ANSWERING_ENGINE = `
  options?.initProgressCallback?.({ progress: 1 });
  return {
    chat: {
      completions: {
        create: async (request) => {
          window.__aiFixture.messages = request.messages;
          return (async function* () {
            yield { choices: [{ delta: { content: "A canned " } }] };
            yield { choices: [{ delta: { content: "answer." } }] };
          })();
        },
      },
    },
  };
`;

const FAILING_ENGINE = `
  throw new Error("the fixture engine refuses");
`;

const serveFixtureLibrary = async (
  page: Page,
  createEngine: string,
): Promise<void> => {
  await page.route(LIBRARY_URL, (route) =>
    route.fulfill({
      contentType: "text/javascript",
      headers: { "access-control-allow-origin": "*" },
      body: fixtureLibrary(createEngine),
    }),
  );
};

const ask = async (page: Page, question: string): Promise<void> => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto("/Wikinder");
  await page.click(".ai-launcher");
  await page.locator(".ai-assistant__window").waitFor({ state: "visible" });
  const input = page.locator(".ai-assistant__input");
  await input.fill(question);
  await input.press("Enter");
};

test("the assistant answers, asked with the article as its system message", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!("gpu" in navigator)) {
      Object.defineProperty(navigator, "gpu", { value: {} });
    }
  });
  await serveFixtureLibrary(page, ANSWERING_ENGINE);
  await ask(page, "What is this page about?");

  const answer = page.locator(".ai-assistant__message--assistant", {
    hasText: "A canned answer.",
  });
  await answer.waitFor({ state: "visible" });

  const asked = await page.evaluate(() => {
    const fixture = (
      window as unknown as {
        __aiFixture?: {
          modelId: string;
          messages: { role: string; content: string }[];
        };
      }
    ).__aiFixture;
    return fixture
      ? {
          modelId: fixture.modelId,
          roles: fixture.messages.map((message) => message.role),
          systemMentionsArticle:
            fixture.messages[0]?.content.includes("Wiki hosts") ?? false,
          question: fixture.messages.at(-1)?.content,
        }
      : null;
  });
  expect(asked?.modelId).toBe("Qwen2.5-1.5B-Instruct-q4f16_1-MLC");
  expect(asked?.roles).toEqual(["system", "user"]);
  expect(asked?.systemMentionsArticle).toBe(true);
  expect(asked?.question).toBe("What is this page about?");

  // The settled exchange is mirrored for the next load.
  await expect
    .poll(() =>
      page.evaluate(() => sessionStorage.getItem("ai-assistant-history")),
    )
    .toContain("A canned answer.");
});

test("an engine that fails to load says so, in the page's language", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!("gpu" in navigator)) {
      Object.defineProperty(navigator, "gpu", { value: {} });
    }
  });
  await serveFixtureLibrary(page, FAILING_ENGINE);
  await ask(page, "What is this page about?");
  const status = page.locator(".ai-assistant__status");
  await expect(status).toHaveText("Something went wrong. Please try again.");
  await expect(status).toBeVisible();
});

test("a browser without WebGPU is told the assistant cannot run", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "gpu", {
      value: undefined,
      configurable: true,
    });
  });
  await ask(page, "What is this page about?");
  const status = page.locator(".ai-assistant__status");
  await expect(status).toHaveText(
    "This browser does not support WebGPU, so the assistant cannot run.",
  );
  await expect(status).toBeVisible();
});
