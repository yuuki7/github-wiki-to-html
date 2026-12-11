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

// The session of a Transformers.js model, prepared: nothing to do
// when the model is already available, otherwise the download,
// reported as it goes. A download that goes quiet for the stall
// limit counts as failed: a wedged WebGPU session creation never
// settles, and the next model should be tried instead of the
// reader waiting forever. The wait settles once: the stall timer,
// the session's completion and its failure are three racers, and
// only the first counts. A later progress report of a session that
// was already given up on must neither be reported nor arm a timer.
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

// One candidate on the provider, with its own worker: the worker is
// created when the candidate is (on the first question, not with the
// page), and terminated when the candidate fails, so a device that
// cannot run one model does not leave its worker behind.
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

  // The models to try, best first: on WebGPU at the
  // precision that runs there, then on WASM, which every
  // modern browser has. Each is made only when its turn
  // comes, so the worker and the library of a model that is
  // never tried never load.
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
