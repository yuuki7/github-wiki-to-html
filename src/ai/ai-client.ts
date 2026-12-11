// The Transformers.js side of the AI: the conversation's mirror in session
// storage and the chat transport from the AI SDK's useChat to the model.
// The conversation lives here, not in the component, so it survives
// navigation. The model runs in a worker (worker.ts) the provider serves.

import {
  type ChatTransport,
  type LanguageModel,
  type UIMessage,
  type UIMessageChunk,
  convertToModelMessages,
  streamText,
} from "ai";
import { z } from "zod";
import { readSessionStorage, writeSessionStorage } from "../platform/storage.ts";
// The model: small, covers the site's languages, and its v4 execution is
// proven in production. Qwen2.5's was not: NaN logits on the q4f16 WebGPU
// path and broken session creation on q4, both measured in the field.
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

// One stored message the conversation can resume from: reader or assistant,
// with its parts. The rest is the SDK's shape, carried untouched; the parts
// are the SDK's to interpret, so they need only be a list.
const storedMessageSchema = z.looseObject({
  role: z.enum(["user", "assistant"]),
  parts: z.array(z.unknown()),
});

// The conversation mirrored in session storage against full page loads.
// Entries that do not fit the shape are dropped one at a time; an
// unparseable store reads as empty.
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

// One model the transport may try: the model, how to get its
// session ready, and how to release it when it cannot be.
export interface ModelCandidate {
  model: LanguageModel;
  // Load the model and warm it up, reporting the download as it
  // goes. Rejects when the device cannot run it.
  prepare: (report: (progress: number) => void) => Promise<void>;
  // Let go of what the candidate holds (its worker).
  dispose: () => void;
}

type CandidateFactory = () => Promise<ModelCandidate>;

// Prepares a Transformers.js session: nothing if available, else the download,
// reported as it goes. Silence for the stall limit fails (a wedged WebGPU
// creation never settles); only the first outcome counts, late progress ignored.
export const prepareSession = async (
  model: {
    availability: () => Promise<string>;
    createSessionWithProgress: (report: (progress: number) => void) => Promise<unknown>;
  },
  report: (progress: number) => void,
  stallLimit: number = preparationStallLimit,
): Promise<void> => {
  if ((await model.availability()) === "available") {
    return;
  }
  await new Promise<void>((resolve, reject) => {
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
      timer = setTimeout(() => settle(new Error("Model preparation stalled")), stallLimit);
    };
    arm();
    model
      .createSessionWithProgress((progress) => {
        if (settled) {
          return;
        }
        report(progress);
        arm();
      })
      .then(
        () => settle(),
        (error: unknown) => settle(error),
      );
  });
};

// One provider candidate with its worker: created with the candidate (first
// question, not page load), terminated when it fails, so no worker is left.
const transformersCandidate =
  (device: "webgpu" | "wasm", dtype: "q4f16" | "q4"): CandidateFactory =>
  async () => {
    const { transformersJS } = await import("@browser-ai/transformers-js");
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    const model = transformersJS(modelId, { device, dtype, worker });
    return {
      model,
      prepare: (report) => prepareSession(model, report),
      dispose: () => worker.terminate(),
    };
  };

// The chat transport: useChat's messages become the model's,
// with the article the reader is on as the system message,
// and the model's streamed reply becomes UI message chunks.
export class TransformersTransport implements ChatTransport<UIMessage> {
  onProgress: (progress: number | null) => void = () => {};
  articleText: () => string = () => "";

  // Models to try, best first: WebGPU at its precision, then WASM. Each is made
  // only on its turn, so an untried model's worker and library never load.
  private readonly makeCandidates: CandidateFactory[];
  private model: LanguageModel | null = null;

  constructor(candidates?: ModelCandidate[]) {
    this.makeCandidates = candidates
      ? candidates.map((candidate) => () => Promise.resolve(candidate))
      : [transformersCandidate("webgpu", "q4f16"), transformersCandidate("wasm", "q4")];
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

  // First model whose session can be prepared: preparing loads and warms it, so
  // a device that cannot run it fails here and the next is tried. sendMessages
  // fails only when neither can run it.
  private async ensureModel(): Promise<LanguageModel> {
    if (this.model) {
      return this.model;
    }
    let failure: unknown = new Error("No model could be prepared");
    for (const makeCandidate of this.makeCandidates) {
      let candidate: ModelCandidate | null = null;
      try {
        // Sequential by design: a candidate is prepared only
        // after the one before it has failed.
        candidate = await makeCandidate();
        await candidate.prepare((progress) => this.onProgress(progress));
        this.model = candidate.model;
        this.onProgress(null);
        return candidate.model;
      } catch (error) {
        candidate?.dispose();
        failure = error;
      }
    }
    throw failure;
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
