import type { ChatTransport, UIMessage, UIMessageChunk } from "ai";
import {
  readLocalStorage,
  readSessionStorage,
  writeLocalStorage,
  writeSessionStorage,
} from "../frame/storage.ts";

// The WebLLM side of the AI (components/ai/Ai.tsx): the loaded
// engine, the model's cache, the conversation's mirror in
// session storage, and the chat transport that carries the
// AI SDK's useChat to the engine. The engine and the
// conversation live in this module, not in the component, so
// they survive navigation.

// The library's own types, for the copy loaded from the CDN
// below: package.json pins its @mlc-ai/web-llm devDependency
// to the same version, so the types describe the code that runs.
type WebLLM = typeof import("@mlc-ai/web-llm");
export type Engine = Awaited<ReturnType<WebLLM["CreateMLCEngine"]>>;

// The model: small, and covered for the site's languages. Its
// answers are not checked for accuracy; the box is a reading
// aid, not a source.
const modelId = "Qwen2.5-1.5B-Instruct-q4f16_1-MLC";

const modelStorageKey = "ai-assistant-model";
const historyStorageKey = "ai-assistant-history";

// WebLLM itself, loaded on first use from the same CDN the
// site already uses for MathJax. The version is pinned exactly.
const libraryUrl = "https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.88/+esm";

// The model reads at most this much of the article: its context
// window must also hold the conversation and the answer.
export const articleTextLimit = 6000;

// How much of the conversation is kept, in messages. Older
// exchanges are dropped, so a long chat still fits the window.
export const historyLimit = 12;

// The failure that means this browser cannot run the AI at
// all, as a class of its own.
export class UnsupportedError extends Error {}

let engine: Engine | null = null;
let enginePromise: Promise<Engine> | null = null;

function getEngine(): Engine | null {
  return engine;
}

export function setEngine(next: Engine | null): void {
  engine = next;
  enginePromise = null;
}

// The conversation as the model sees it: one message's text.
export function messageText(message: UIMessage): string {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");
}

// The conversation mirrored in session storage, as UI
// messages, against full page loads.
export function loadHistory(): UIMessage[] {
  try {
    const stored = readSessionStorage(historyStorageKey);
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (message): message is UIMessage =>
        typeof message === "object" &&
        message !== null &&
        ((message as UIMessage).role === "user" ||
          (message as UIMessage).role === "assistant") &&
        Array.isArray((message as UIMessage).parts),
    );
  } catch {
    return [];
  }
}

export function saveHistory(messages: UIMessage[]): void {
  const kept = messages
    .filter((message) => message.role !== "system")
    .slice(-historyLimit);
  writeSessionStorage(historyStorageKey, JSON.stringify(kept));
}

// Import the library and ask it whether the model is already
// in the browser's cache. Null when the library itself cannot
// be loaded.
async function checkCache(): Promise<{
  webllm: WebLLM;
  cached: boolean;
} | null> {
  try {
    const webllm = (await import(
      /* webpackIgnore: true */ libraryUrl
    )) as WebLLM;
    let cached = false;
    try {
      cached = await webllm.hasModelInCache(modelId);
    } catch {
      cached = false;
    }
    return { webllm, cached };
  } catch {
    return null;
  }
}

// Drop the previous model from the browser's cache, when the
// site's model has changed since the last visit, and remember
// the current one.
async function dropPreviousModel(webllm: WebLLM): Promise<void> {
  const previous = readLocalStorage(modelStorageKey);
  if (previous !== null && previous !== modelId) {
    try {
      await webllm.deleteModelAllInfoInCache(previous);
    } catch {
      // The old cache stays.
    }
  }
  writeLocalStorage(modelStorageKey, modelId);
}

// Load the engine on first use, reporting progress through the
// callback the component gave the transport. Concurrent callers
// share the single in-flight initialization so CreateMLCEngine is
// never invoked twice.
async function ensureEngine(
  onProgress: (progress: number | null, cached: boolean) => void,
): Promise<Engine> {
  const existing = getEngine();
  if (existing) return existing;
  if (enginePromise) return enginePromise;

  enginePromise = (async () => {
    if (!navigator.gpu) throw new UnsupportedError("WebGPU unsupported");
    const found = await checkCache();
    if (!found) throw new Error("WebLLM failed to load");
    await dropPreviousModel(found.webllm);
    const created = await found.webllm.CreateMLCEngine(modelId, {
      initProgressCallback: (report) => {
        onProgress(report.progress, found.cached);
      },
    });
    setEngine(created);
    onProgress(null, found.cached);
    return created;
  })().catch((error) => {
    enginePromise = null;
    throw error;
  });

  return enginePromise;
}

// The chat transport: useChat's messages become the engine's,
// with the article the reader is on as the system message,
// and the engine's streamed reply becomes UI message chunks.
export class WebLlmTransport implements ChatTransport<UIMessage> {
  onProgress: (progress: number | null, cached: boolean) => void = () => {};
  articleText: () => string = () => "";

  // The chat hook's handlers, registered as the strings and
  // the page change under it. Registration is a method, so
  // the transport stays the one place its fields are written.
  setHandlers(handlers: {
    onProgress: (progress: number | null, cached: boolean) => void;
    articleText: () => string;
  }): void {
    this.onProgress = handlers.onProgress;
    this.articleText = handlers.articleText;
  }

  async sendMessages({
    messages,
  }: {
    messages: UIMessage[];
  }): Promise<ReadableStream<UIMessageChunk>> {
    const activeEngine = await ensureEngine(this.onProgress);
    const modelMessages = [
      {
        role: "system" as const,
        content:
          "You are an assistant on a wiki article page. The article " +
          "is below. Summarize it when asked, and answer questions " +
          "about it. Always reply in the article's language.\n\n" +
          this.articleText().slice(0, articleTextLimit),
      },
      ...messages
        .filter(
          (message) => message.role === "user" || message.role === "assistant",
        )
        .slice(-historyLimit)
        .map((message) => ({
          role: message.role as "user" | "assistant",
          content: messageText(message),
        })),
    ];
    const chunks = await activeEngine.chat.completions.create({
      messages: modelMessages,
      stream: true,
    });
    const id = "reply";
    return new ReadableStream<UIMessageChunk>({
      async start(controller) {
        controller.enqueue({ type: "text-start", id });
        for await (const chunk of chunks) {
          const delta = chunk.choices[0]?.delta?.content ?? "";
          if (delta) controller.enqueue({ type: "text-delta", id, delta });
        }
        controller.enqueue({ type: "text-end", id });
        controller.enqueue({ type: "finish", finishReason: "stop" });
        controller.close();
      },
    });
  }

  async reconnectToStream(): Promise<ReadableStream<UIMessageChunk> | null> {
    return null;
  }
}
