import {
  type ChatTransport,
  type LanguageModel,
  type UIMessage,
  type UIMessageChunk,
  convertToModelMessages,
  streamText,
} from "ai";
import { TransformersJSLanguageModel, transformersJS } from "@browser-ai/transformers-js";
import { z } from "zod";
import { readSessionStorage, writeSessionStorage } from "../platform/storage.ts";

// The Transformers.js side of the AI (components/ai/Ai.tsx):
// the conversation's mirror in session storage, and the
// chat transport that carries the AI SDK's useChat to the
// model. The conversation lives in this module, not in the
// component, so it survives navigation. The model is the
// provider's language model (@browser-ai/transformers-js),
// and it runs in a worker (worker.ts), which the provider's
// handler serves.

// The model: small, covered for the site's languages, and
// a model whose Transformers.js v4 execution is proven in
// production use. (Qwen2.5's was not: on the v4 runtime its
// q4f16 WebGPU path produces NaN logits and its q4 path
// dies in session creation, both measured in the field.)
const modelId = "onnx-community/Qwen3.5-0.8B-ONNX";

const historyStorageKey = "ai-assistant-history";

// The model reads at most this much of the article: its context
// window must also hold the conversation and the answer.
export const articleTextLimit = 6000;

// How much of the conversation is kept, in messages. Older
// exchanges are dropped, so a long chat still fits the window.
export const historyLimit = 12;

// How long model preparation may go without progress or
// settlement before it counts as stalled, in milliseconds.
const preparationStallLimit = 60_000;

// The conversation as the model sees it: one message's text.
export const messageText = (message: UIMessage): string =>
  message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");

// The shape of one stored message the conversation can
// resume from: a reader's or the assistant's message, with
// its parts. The rest of the message is the SDK's own
// shape, carried through untouched; the parts themselves
// are the SDK's to interpret, so they are only required
// to be a list.
const storedMessageSchema = z.looseObject({
  role: z.enum(["user", "assistant"]),
  parts: z.array(z.unknown()),
});

// The conversation mirrored in session storage, as UI
// messages, against full page loads. A stored value that
// is not a list of such messages — an older shape, a
// hand-edited store — loses the entries that do not fit,
// one at a time, and a store that does not parse at all
// reads as an empty conversation.
export const loadHistory = (): UIMessage[] => {
  try {
    const stored = readSessionStorage(historyStorageKey);
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    if (!Array.isArray(parsed)) {
      return [];
    }
    const messages: UIMessage[] = [];
    for (const candidate of parsed) {
      const result = storedMessageSchema.safeParse(candidate);
      if (result.success) {
        messages.push(result.data as unknown as UIMessage);
      }
    }
    return messages;
  } catch {
    return [];
  }
};

export const saveHistory = (messages: UIMessage[]): void => {
  const kept = messages.filter((message) => message.role !== "system").slice(-historyLimit);
  writeSessionStorage(historyStorageKey, JSON.stringify(kept));
};

// The chat transport: useChat's messages become the model's,
// with the article the reader is on as the system message,
// and the model's streamed reply becomes UI message chunks.
export class TransformersTransport implements ChatTransport<UIMessage> {
  onProgress: (progress: number | null) => void = () => {};
  articleText: () => string = () => "";

  // The models to try, best first: on WebGPU at the
  // precision that runs there, then on WASM, which every
  // modern browser has. Each is made only when its turn
  // comes, so the worker of a model that is never tried
  // never starts.
  private readonly makeModels: (() => LanguageModel)[];
  private model: LanguageModel | null = null;

  constructor(models?: LanguageModel[]) {
    this.makeModels = models
      ? models.map((model) => () => model)
      : [
          () =>
            transformersJS(modelId, {
              device: "webgpu",
              dtype: "q4f16",
              worker: new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
            }),
          () =>
            transformersJS(modelId, {
              device: "wasm",
              dtype: "q4",
              worker: new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
            }),
        ];
  }

  // The chat hook's handlers, registered as the strings and
  // the page change under it. Registration is a method, so
  // the transport stays the one place its fields are written.
  setHandlers(handlers: {
    onProgress: (progress: number | null) => void;
    articleText: () => string;
  }): void {
    this.onProgress = handlers.onProgress;
    this.articleText = handlers.articleText;
  }

  // The first model whose session can be prepared. Preparing
  // a session loads the model in its worker and warms it up,
  // so a device that cannot run the model — no WebGPU
  // adapter, a failed shader compile — fails here and the
  // next model is tried: the assistant runs on either, and
  // sendMessages fails only when neither can run it.
  private async ensureModel(): Promise<LanguageModel> {
    if (this.model) {
      return this.model;
    }
    let failure: unknown = new Error("No model could be prepared");
    for (const makeModel of this.makeModels) {
      const candidate = makeModel();
      try {
        // Sequential by design: a candidate is prepared only
        // after the one before it has failed.
        await this.prepare(candidate);
        this.model = candidate;
        return candidate;
      } catch (error) {
        failure = error;
      }
    }
    throw failure;
  }

  // Create the model's session before its first generation,
  // reporting the download through onProgress. A model that
  // is not the provider's (a test's fixture) has no session
  // to prepare. Preparation that stalls — no progress and
  // no settlement for a minute, as a wedged WebGPU session
  // creation does — counts as failure, so the next model
  // is tried instead of the reader waiting forever.
  private async prepare(model: LanguageModel): Promise<void> {
    if (!(model instanceof TransformersJSLanguageModel)) {
      return;
    }
    if ((await model.availability()) === "available") {
      return;
    }
    await new Promise<void>((resolve, reject) => {
      // The promise settles once: the stall timer, the session's
      // completion and its failure are three racers, and only the
      // first counts. A later progress report of a session that
      // was already given up on must neither show a loading
      // percentage after the failure nor arm a timer for it.
      let timer: ReturnType<typeof setTimeout>;
      let settled = false;
      const settle = (error?: unknown): void => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        if (error === undefined) {
          resolve();
        } else {
          reject(error instanceof Error ? error : new Error(String(error)));
        }
      };
      const arm = (): void => {
        clearTimeout(timer);
        timer = setTimeout(
          () => settle(new Error("Model preparation stalled")),
          preparationStallLimit,
        );
      };
      arm();
      model
        .createSessionWithProgress((progress) => {
          if (settled) {
            return;
          }
          this.onProgress(progress);
          arm();
        })
        .then(
          () => settle(),
          (error: unknown) => settle(error),
        );
    });
    this.onProgress(null);
  }

  async sendMessages({
    messages,
    abortSignal,
  }: {
    messages: UIMessage[];
    abortSignal: AbortSignal | undefined;
  }): Promise<ReadableStream<UIMessageChunk>> {
    const model = await this.ensureModel();
    const prompt = await convertToModelMessages(
      messages
        .filter((message) => message.role === "user" || message.role === "assistant")
        .slice(-historyLimit),
    );
    const result = streamText({
      model,
      // An explicit bound: the provider's default is 4096,
      // and a model whose generation degenerates must not
      // be able to burn it all.
      maxOutputTokens: 1024,
      // The system message goes through the instructions
      // option: the SDK no longer allows it inside messages.
      instructions: `You are an AI assistant on a wiki site. The article the reader is viewing is below; use it as context when it is relevant. Always reply in the article's language.\n\n${this.articleText().slice(0, articleTextLimit)}`,
      messages: prompt,
      ...(abortSignal ? { abortSignal } : {}),
    });
    return result.toUIMessageStream();
  }

  reconnectToStream(): Promise<ReadableStream<UIMessageChunk> | null> {
    return Promise.resolve(null);
  }
}
