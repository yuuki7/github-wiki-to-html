import { expect, test, type Page } from "@playwright/test";

// The assistant's answer path, against a fixture worker.
// In production the engine is Transformers.js, running a
// model in a worker on the reader's own machine through
// the @browser-ai/transformers-js provider: none of that
// can stand in a formal test, and none of it is the site's
// own behaviour. What is the site's — asking the provider
// to load the site's model, on WebGPU first and on WASM
// when WebGPU cannot run it, with the article as the
// system message's context, streaming the reply into the
// conversation, mirroring the exchange, and saying so when
// the engine cannot run — is pinned here with the Worker
// replaced, before the page's own scripts run, by a
// fixture that speaks the provider's protocol, records
// what it was asked to load and to answer, and answers
// canned words.

const fixtureWorker = (onLoad: string): string => `
class FixtureWorker {
  constructor() {
    this.listeners = new Set();
    this.onmessage = null;
  }
  addEventListener(type, listener) {
    if (type === "message") this.listeners.add(listener);
  }
  removeEventListener(type, listener) {
    this.listeners.delete(listener);
  }
  terminate() {}
  postMessage(data) {
    if (data.type === "load") {
      const fixture = (window.__aiFixture ??= { loads: [] });
      fixture.loads.push({
        modelId: data.data.modelId,
        device: data.data.device,
        dtype: data.data.dtype,
      });
      ${onLoad}
    } else if (data.type === "generate") {
      window.__aiFixture.messages = data.data;
      this.deliver({ status: "update", output: "A canned " });
      this.deliver({ status: "update", output: "answer." });
      this.deliver({
        status: "complete",
        output: "A canned answer.",
        inputLength: 10,
        numTokens: 2,
      });
    }
  }
  deliver(data) {
    setTimeout(() => {
      const event = { data };
      for (const listener of this.listeners) listener(event);
      if (this.onmessage) this.onmessage(event);
    }, 0);
  }
}
window.Worker = FixtureWorker;
`;

// A load that succeeds — except on WebGPU in a browser
// that has none, where it fails the way the real load
// would, so the transport's WASM fallback is what answers.
const ANSWERING_LOAD = `
  if (data.data.device === "webgpu" && !navigator.gpu) {
    this.deliver({ status: "error", data: "the fixture has no WebGPU" });
    return;
  }
  this.deliver({ status: "progress", file: "onnx/model_q4f16.onnx", loaded: 50, total: 100 });
  this.deliver({ status: "done", file: "onnx/model_q4f16.onnx" });
  this.deliver({ status: "ready" });
`;

const FAILING_LOAD = `
  this.deliver({ status: "error", data: "the fixture engine refuses" });
`;

const installFixtureWorker = async (page: Page, onLoad: string): Promise<void> => {
  await page.addInitScript(fixtureWorker(onLoad));
};

const stubGpu = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    if (!("gpu" in navigator)) {
      Object.defineProperty(navigator, "gpu", { value: {} });
    }
  });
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

type Fixture = {
  loads: { modelId: string; device: string; dtype: string }[];
  messages: { role: string; content: string }[] | undefined;
};

const readFixture = (page: Page): Promise<Fixture | null> =>
  page.evaluate(() => {
    const fixture = (window as unknown as { __aiFixture?: Fixture }).__aiFixture;
    return fixture ? { loads: fixture.loads, messages: fixture.messages } : null;
  });

test("the assistant answers, asked with the article as its system message", async ({ page }) => {
  await stubGpu(page);
  await installFixtureWorker(page, ANSWERING_LOAD);
  await ask(page, "What is this page about?");

  const answer = page.locator(".ai-assistant__message--assistant", {
    hasText: "A canned answer.",
  });
  await answer.waitFor({ state: "visible" });

  const asked = await readFixture(page);
  expect(asked?.loads).toEqual([
    { modelId: "onnx-community/Qwen3.5-0.8B-ONNX", device: "webgpu", dtype: "q4f16" },
  ]);
  expect(asked?.messages?.map((message) => message.role)).toEqual(["system", "user"]);
  expect(asked?.messages?.[0]?.content).toContain("Wiki hosts");
  expect(asked?.messages?.at(-1)?.content).toBe("What is this page about?");

  // The settled exchange is mirrored for the next load.
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem("ai-assistant-history")))
    .toContain("A canned answer.");
});

test("an engine that fails to load says so, in the page's language", async ({ page }) => {
  await stubGpu(page);
  await installFixtureWorker(page, FAILING_LOAD);
  await ask(page, "What is this page about?");
  const status = page.locator(".ai-assistant__status");
  await expect(status).toHaveText("Something went wrong. Please try again.");
  await expect(status).toBeVisible();
});

test("a browser without WebGPU still gets an answer, from the WASM model", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "gpu", {
      value: undefined,
      configurable: true,
    });
  });
  await installFixtureWorker(page, ANSWERING_LOAD);
  await ask(page, "What is this page about?");
  const answer = page.locator(".ai-assistant__message--assistant", {
    hasText: "A canned answer.",
  });
  await answer.waitFor({ state: "visible" });

  // The WebGPU load was refused, and the WASM model was
  // loaded in its place.
  const asked = await readFixture(page);
  expect(asked?.loads.map((load) => load.device)).toEqual(["webgpu", "wasm"]);
});
