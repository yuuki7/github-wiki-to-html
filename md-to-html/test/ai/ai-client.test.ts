import assert from "node:assert/strict";
import { test } from "vitest";
import type { UIMessage, UIMessageChunk } from "ai";
import {
  articleTextLimit,
  historyLimit,
  loadHistory,
  messageText,
  saveHistory,
  setEngine,
  WebLlmTransport,
  type Engine,
} from "../../lib/ai/ai-client.ts";

// messageText is the one part of the AI client that is a
// pure reading of a message: the text the model is sent,
// taken from the message's text parts alone.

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

// The transport, against a fixture engine: the model's
// side of the conversation — what it is sent, and how its
// streamed reply becomes UI chunks — with no model, no
// GPU, and no network. The engine is the fixture; the
// transport under test is the real one.

const userMessage = (text: string): UIMessage => ({
  id: text,
  role: "user",
  parts: [{ type: "text", text }],
});

const fixtureEngine = (
  deltas: string[],
  seen: { messages?: { role: string; content: string }[] },
): Engine =>
  ({
    chat: {
      completions: {
        create: async (request: {
          messages: { role: string; content: string }[];
        }) => {
          seen.messages = request.messages;
          return (async function* () {
            for (const delta of deltas) {
              yield { choices: [{ delta: { content: delta } }] };
            }
          })();
        },
      },
    },
  }) as unknown as Engine;

const readChunks = async (
  stream: ReadableStream<UIMessageChunk>,
): Promise<UIMessageChunk[]> => {
  const chunks: UIMessageChunk[] = [];
  const reader = stream.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return chunks;
    chunks.push(value);
  }
};

test("the transport streams the engine's reply as UI chunks", async () => {
  const seen: { messages?: { role: string; content: string }[] } = {};
  setEngine(fixtureEngine(["Hello", "", " world"], seen));
  try {
    const transport = new WebLlmTransport();
    transport.articleText = () => "The article body.";
    const chunks = await readChunks(
      await transport.sendMessages({ messages: [userMessage("Hi?")] }),
    );
    assert.deepEqual(chunks, [
      { type: "text-start", id: "reply" },
      { type: "text-delta", id: "reply", delta: "Hello" },
      { type: "text-delta", id: "reply", delta: " world" },
      { type: "text-end", id: "reply" },
      { type: "finish", finishReason: "stop" },
    ]);
  } finally {
    setEngine(null);
  }
});

test("the model is sent the article as its system message, then the conversation", async () => {
  const seen: { messages?: { role: string; content: string }[] } = {};
  setEngine(fixtureEngine(["ok"], seen));
  try {
    const transport = new WebLlmTransport();
    transport.articleText = () => "The article body.";
    await readChunks(
      await transport.sendMessages({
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
    assert.equal(seen.messages?.[0]?.role, "system");
    assert.match(seen.messages?.[0]?.content ?? "", /The article body\./);
    assert.deepEqual(seen.messages?.slice(1), [
      { role: "user", content: "First?" },
      { role: "assistant", content: "First answer." },
      { role: "user", content: "Second?" },
    ]);
  } finally {
    setEngine(null);
  }
});

test("the article and the history are cut to their limits", async () => {
  const seen: { messages?: { role: string; content: string }[] } = {};
  setEngine(fixtureEngine(["ok"], seen));
  try {
    const transport = new WebLlmTransport();
    transport.articleText = () => "x".repeat(articleTextLimit + 500);
    const many = Array.from({ length: historyLimit + 5 }, (_, i) =>
      userMessage(`m${i}`),
    );
    await readChunks(await transport.sendMessages({ messages: many }));
    const system = seen.messages?.[0]?.content ?? "";
    assert.equal(system.endsWith("x".repeat(articleTextLimit)), true);
    assert.equal(system.includes("x".repeat(articleTextLimit + 1)), false);
    assert.equal(seen.messages?.length, 1 + historyLimit);
    assert.equal(seen.messages?.[1]?.content, "m5");
  } finally {
    setEngine(null);
  }
});

test("there is no stream to reconnect to", async () => {
  assert.equal(await new WebLlmTransport().reconnectToStream(), null);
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
      ...Array.from({ length: historyLimit + 3 }, (_, i) =>
        userMessage(`m${i}`),
      ),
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
      loadHistory().map((message) => message.id),
      ["kept"],
    );
  } finally {
    delete (globalThis as { sessionStorage?: unknown }).sessionStorage;
  }
});
