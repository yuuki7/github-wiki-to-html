import { TransformersJSWorkerHandler } from "@browser-ai/transformers-js";

// The AI's engine room: the worker that owns the model, so
// loading it and generating with it never block the page's
// thread. The handler is the provider's: the main thread
// (the transport in ai-client.ts) names the model and the
// device in a "load" message, and the handler loads it,
// reports the download as it goes, streams each reply's
// tokens back as they are produced, and answers "complete"
// or "error" for each generation.
const handler = new TransformersJSWorkerHandler();

self.onmessage = (msg: MessageEvent) => {
  handler.onmessage(msg);
};
