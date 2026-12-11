import { TransformersJSWorkerHandler } from "@browser-ai/transformers-js";

// The AI's engine room: the worker that owns the model, so loading and
// generating never block the page. The provider's handler receives "load"
// (model, device), streams tokens, and answers "complete" or "error".
const handler = new TransformersJSWorkerHandler();

self.onmessage = (msg: MessageEvent) => {
  handler.onmessage(msg);
};
