// AI chat outside the component: history mirrored in session storage, and
// the transport from useChat to a model running in a worker this module
// creates.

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
// Small and multilingual, and measured working on Transformers.js v4;
// Qwen2.5 gave NaN logits on q4f16 WebGPU and broken q4 session creation.
const modelId = "onnx-community/Qwen3.5-0.8B-ONNX";

const historyStorageKey = "ai-assistant-history";

// Article characters sent as context; the window must also hold the
// conversation and answer.
export const articleTextLimit = 6000;

// Messages kept in storage and sent to the model; older ones are dropped
// to fit the window.
export const historyLimit = 12;

// How long model preparation may go without progress or
// settlement before it counts as stalled, in milliseconds.
const preparationStallLimit = 60_000;

// A message's text parts joined; non-text parts are dropped.
export const messageText = (message: UIMessage): string =>
  message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");

// Stored messages are trusted beyond role and a parts list: unknown fields
// pass through, and parts are the SDK's to interpret.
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

export interface ModelCandidate {
  model: LanguageModel;
  // Load and warm up, reporting download progress; rejects on any failure
  // to become ready.
  prepare: (report: (progress: number) => void) => Promise<void>;
  dispose: () => void;
}

type CandidateFactory = () => Promise<ModelCandidate>;

// Prepare a session unless already available. Once creation starts, silence
// for the stall limit fails it; the first outcome wins.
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

// Worker created lazily on first use and terminated if preparation fails;
// the winning candidate keeps its worker.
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

// Chat transport: useChat messages plus the current article as instructions
// become the model's input; its streamed reply becomes UI chunks.
export class TransformersTransport implements ChatTransport<UIMessage> {
  onProgress: (progress: number | null) => void = () => {};
  articleText: () => string = () => "";

  // Default candidates, tried in order: WebGPU q4f16, then WASM q4. Each is
  // built only on its turn.
  private readonly makeCandidates: CandidateFactory[];
  private model: LanguageModel | null = null;

  constructor(candidates?: ModelCandidate[]) {
    this.makeCandidates = candidates
      ? candidates.map((candidate) => () => Promise.resolve(candidate))
      : [transformersCandidate("webgpu", "q4f16"), transformersCandidate("wasm", "q4")];
  }

  // Refresh the progress and article-text callbacks as the hook's strings
  // and page change.
  setHandlers(handlers: {
    onProgress: (progress: number | null) => void;
    articleText: () => string;
  }): void {
    this.onProgress = handlers.onProgress;
    this.articleText = handlers.articleText;
  }

  // First candidate that prepares wins; if every candidate fails, the last
  // failure is thrown.
  private async ensureModel(): Promise<LanguageModel> {
    if (this.model) {
      return this.model;
    }
    let failure: unknown = new Error("No model could be prepared");
    for (const makeCandidate of this.makeCandidates) {
      let candidate: ModelCandidate | null = null;
      try {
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
