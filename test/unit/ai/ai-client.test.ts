import assert from "node:assert/strict";
import { test, vi } from "vitest";
import type { UIMessage, UIMessageChunk } from "ai";
import { MockLanguageModelV4, simulateReadableStream } from "ai/test";
import {
  type ModelCandidate,
  TransformersTransport,
  articleTextLimit,
  historyLimit,
  loadHistory,
  messageText,
  prepareSession,
  saveHistory,
} from "../../../src/ai/ai-client.ts";

// The one part of the AI client that is a pure reading of a
// message is messageText: the text the model is sent, taken
// from the message's text parts alone.

const message = (parts: UIMessage["parts"]): UIMessage => ({
  id: "1",
  role: "user",
  parts,
});

test("messageText joins the text parts in order", () => {
  assert.equal(
    messageText(
      message([
        { type: "text", text: "Hello, " },
        { type: "text", text: "world" },
      ]),
    ),
    "Hello, world",
  );
});

test("messageText leaves out the parts that are not text", () => {
  assert.equal(
    messageText(
      message([
        { type: "text", text: "a" },
        { type: "reasoning", text: "thinking" },
        { type: "step-start" },
        { type: "text", text: "b" },
      ]),
    ),
    "ab",
  );
});

test("messageText of a message with no text is empty", () => {
  assert.equal(messageText(message([])), "");
  assert.equal(messageText(message([{ type: "step-start" }])), "");
});

// The transport, against a fixture model: the model's
// side of the conversation — what it is sent, and how its
// streamed reply becomes UI chunks — with no real model,
// no GPU, and no network. The model is the AI SDK's own
// test double; the transport under test is the real one.

const userMessage = (text: string): UIMessage => ({
  id: text,
  role: "user",
  parts: [{ type: "text", text }],
});

interface PromptMessage {
  role: string;
  content: unknown;
}

// The stream parts the fixture model emits, taken from
// the mock's own stream type.
type ModelStreamPart =
  Awaited<ReturnType<MockLanguageModelV4["doStream"]>>["stream"] extends ReadableStream<infer Part>
    ? Part
    : never;

// A candidate around a fixture model: no session to prepare and
// nothing to release.
const candidate = (model: MockLanguageModelV4): ModelCandidate => ({
  model,
  prepare: async () => {},
  dispose: () => {},
});

const fixtureModel = (deltas: string[], seen: { prompt?: PromptMessage[] }): MockLanguageModelV4 =>
  new MockLanguageModelV4({
    doStream: (options) => {
      seen.prompt = options.prompt as PromptMessage[];
      const parts: ModelStreamPart[] = [
        { type: "stream-start", warnings: [] },
        { type: "text-start", id: "reply" },
        ...deltas.map((delta): ModelStreamPart => ({ type: "text-delta", id: "reply", delta })),
        { type: "text-end", id: "reply" },
        {
          type: "finish",
          finishReason: { unified: "stop", raw: "stop" },
          usage: {
            inputTokens: {
              total: 10,
              noCache: undefined,
              cacheRead: undefined,
              cacheWrite: undefined,
            },
            outputTokens: { total: 3, text: undefined, reasoning: undefined },
          },
        },
      ];
      return Promise.resolve({ stream: simulateReadableStream({ chunks: parts }) });
    },
  });

// A prompt message's text, whether the conversion kept it
// as one string (the system message) or as text parts.
const promptText = (content: unknown): string => {
  if (typeof content === "string") {
    return content;
  }
  if (!Array.isArray(content)) {
    return "";
  }
  return content
    .filter(
      (part): part is { type: "text"; text: string } =>
        typeof part === "object" && part !== null && (part as { type?: string }).type === "text",
    )
    .map((part) => part.text)
    .join("");
};

const readChunks = async (stream: ReadableStream<UIMessageChunk>): Promise<UIMessageChunk[]> => {
  const chunks: UIMessageChunk[] = [];
  const reader = stream.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      return chunks;
    }
    chunks.push(value);
  }
};

test("the transport streams the model's reply as UI chunks", async () => {
  const seen: { prompt?: PromptMessage[] } = {};
  const transport = new TransformersTransport([candidate(fixtureModel(["Hello", " world"], seen))]);
  transport.articleText = () => "The article body.";
  const chunks = await readChunks(
    await transport.sendMessages({ abortSignal: undefined, messages: [userMessage("Hi?")] }),
  );
  const deltas = chunks.filter((chunk) => chunk.type === "text-delta");
  assert.deepEqual(deltas, [
    { type: "text-delta", id: "reply", delta: "Hello" },
    { type: "text-delta", id: "reply", delta: " world" },
  ]);
  assert.equal(chunks.at(-1)?.type, "finish");
});

test("the model is sent the article as its system message, then the conversation", async () => {
  const seen: { prompt?: PromptMessage[] } = {};
  const transport = new TransformersTransport([candidate(fixtureModel(["ok"], seen))]);
  transport.articleText = () => "The article body.";
  await readChunks(
    await transport.sendMessages({
      abortSignal: undefined,
      messages: [
        { id: "s", role: "system", parts: [{ type: "text", text: "x" }] },
        userMessage("First?"),
        {
          id: "a",
          role: "assistant",
          parts: [{ type: "text", text: "First answer." }],
        },
        userMessage("Second?"),
      ],
    }),
  );
  assert.equal(seen.prompt?.[0]?.role, "system");
  assert.match(promptText(seen.prompt?.[0]?.content), /The article body\./u);
  assert.deepEqual(
    seen.prompt
      ?.slice(1)
      .map((entry) => ({ role: entry.role, content: promptText(entry.content) })),
    [
      { role: "user", content: "First?" },
      { role: "assistant", content: "First answer." },
      { role: "user", content: "Second?" },
    ],
  );
});

test("the article and the history are cut to their limits", async () => {
  const seen: { prompt?: PromptMessage[] } = {};
  const transport = new TransformersTransport([candidate(fixtureModel(["ok"], seen))]);
  transport.articleText = () => "x".repeat(articleTextLimit + 500);
  const many = Array.from({ length: historyLimit + 5 }, (_, i) => userMessage(`m${i}`));
  await readChunks(await transport.sendMessages({ abortSignal: undefined, messages: many }));
  const system = promptText(seen.prompt?.[0]?.content);
  assert.equal(system.endsWith("x".repeat(articleTextLimit)), true);
  assert.equal(system.includes("x".repeat(articleTextLimit + 1)), false);
  assert.equal(seen.prompt?.length, 1 + historyLimit);
  assert.equal(promptText(seen.prompt?.[1]?.content), "m5");
});

test("there is no stream to reconnect to", async () => {
  assert.equal(await new TransformersTransport([]).reconnectToStream(), null);
});

test("the conversation's mirror keeps the last exchanges, without the system", () => {
  const store = new Map<string, string>();
  const shim = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  };
  (globalThis as { sessionStorage?: unknown }).sessionStorage = shim;
  try {
    const messages: UIMessage[] = [
      { id: "s", role: "system", parts: [{ type: "text", text: "x" }] },
      ...Array.from({ length: historyLimit + 3 }, (_, i) => userMessage(`m${i}`)),
    ];
    saveHistory(messages);
    const restored = loadHistory();
    assert.equal(restored.length, historyLimit);
    assert.equal(restored[0]?.id, "m3");

    store.set("ai-assistant-history", "not json");
    assert.deepEqual(loadHistory(), []);
    store.set(
      "ai-assistant-history",
      JSON.stringify([{ role: "tool", parts: [] }, userMessage("kept")]),
    );
    assert.deepEqual(
      loadHistory().map((entry) => entry.id),
      ["kept"],
    );
  } finally {
    delete (globalThis as { sessionStorage?: unknown }).sessionStorage;
  }
});

// Model preparation, against a structural fake: the session's
// download is the only thing it does, so its reporting and its
// stall judgement are pinned without a model, a GPU or a network.
const fakeSessionModel = ({
  availability = "downloadable",
  onProgress,
  result = Promise.resolve(),
}: {
  availability?: string;
  onProgress?: (report: (progress: number) => void) => void;
  result?: Promise<unknown>;
}) => {
  const reports: ((progress: number) => void)[] = [];
  let created = 0;
  return {
    model: {
      availability: async () => availability,
      createSessionWithProgress: (report: (progress: number) => void) => {
        created += 1;
        reports.push(report);
        onProgress?.(report);
        return result;
      },
    },
    reports,
    created: () => created,
  };
};

test("a model already available needs no session", async () => {
  const fake = fakeSessionModel({ availability: "available" });
  await prepareSession(fake.model, () => {});
  assert.equal(fake.created(), 0);
});

test("preparing a session reports its download and settles with it", async () => {
  const seen: number[] = [];
  const fake = fakeSessionModel({ onProgress: (report) => report(0.5) });
  await prepareSession(fake.model, (progress) => seen.push(progress));
  assert.deepEqual(seen, [0.5]);
});

test("a session that fails rejects with the same failure", async () => {
  const fake = fakeSessionModel({ result: Promise.reject(new Error("no adapter")) });
  await assert.rejects(
    prepareSession(fake.model, () => {}),
    /no adapter/u,
  );
});

test("a stalled session is given up on, and its late progress ignored", async () => {
  vi.useFakeTimers();
  try {
    const seen: number[] = [];
    let finish!: () => void;
    const result = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const fake = fakeSessionModel({ result });
    const prepared = prepareSession(fake.model, (progress) => seen.push(progress), 1000);
    const outcome = assert.rejects(prepared, /Model preparation stalled/u);
    await vi.advanceTimersByTimeAsync(1000);
    await outcome;
    // The abandoned session goes on reporting; nothing is shown,
    // and no timer of it is left behind.
    fake.reports[0]?.(0.9);
    assert.deepEqual(seen, []);
    assert.equal(vi.getTimerCount(), 0);
    finish();
  } finally {
    vi.useRealTimers();
  }
});
