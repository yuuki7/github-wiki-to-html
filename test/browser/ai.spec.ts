import { type Page, expect, test } from "@playwright/test";

// Answer path against a fixture worker, so no real model loads: model
// choice, article context, history mirroring, failure text, and the WASM
// fallback are pinned here.

// Fixture speaking the Transformers.js worker protocol: records load
// requests and messages, answers canned words. Installed via
// addInitScript, before page scripts.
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
      const fixture = (window.aiFixture ??= { loads: [] });
      fixture.loads.push({
        modelId: data.data.modelId,
        device: data.data.device,
        dtype: data.data.dtype,
      });
      ${onLoad}
    } else if (data.type === "generate") {
      window.aiFixture.messages = data.data;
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

// Succeeds, unless WebGPU is requested and navigator.gpu is absent: then
// it errors, exercising the transport's WASM fallback. Progress events
// mimic a real load.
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
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto("/Wikinder");
  await page.click('button[aria-label="AI"]');
  await page.locator("[data-ai-frame] > div").waitFor({ state: "visible" });
  const input = page.locator("textarea");
  await input.fill(question);
  await input.press("Enter");
};

interface Fixture {
  loads: { modelId: string; device: string; dtype: string }[];
  messages: { role: string; content: string }[] | undefined;
}

const readFixture = (page: Page): Promise<Fixture | null> =>
  page.evaluate(() => {
    const fixture = (window as unknown as { aiFixture?: Fixture }).aiFixture;
    return fixture ? { loads: fixture.loads, messages: fixture.messages } : null;
  });

test("the assistant answers, asked with the article as its system message", async ({ page }) => {
  await stubGpu(page);
  await installFixtureWorker(page, ANSWERING_LOAD);
  await ask(page, "What is this page about?");

  const answer = page.locator('[data-role="assistant"]', {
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

  // The answer is mirrored into session history.
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem("ai-assistant-history")))
    .toContain("A canned answer.");
});

test("an engine that fails to load says so, in the page's language", async ({ page }) => {
  await stubGpu(page);
  await installFixtureWorker(page, FAILING_LOAD);
  await ask(page, "What is this page about?");
  const status = page.locator("[data-ai-status]");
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
  const answer = page.locator('[data-role="assistant"]', {
    hasText: "A canned answer.",
  });
  await answer.waitFor({ state: "visible" });

  const asked = await readFixture(page);
  expect(asked?.loads.map((load) => load.device)).toEqual(["webgpu", "wasm"]);
});
