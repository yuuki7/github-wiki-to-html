import { TransformersJSWorkerHandler } from "@browser-ai/transformers-js";

// Worker entry point: the provider handler owns the model here, so loading
// and generation never block the page.
const handler = new TransformersJSWorkerHandler();

self.onmessage = (msg: MessageEvent) => {
  handler.onmessage(msg);
};
