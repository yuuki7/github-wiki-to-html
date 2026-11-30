import assert from "node:assert/strict";
import test from "node:test";
import type { UIMessage } from "ai";
import { messageText } from "../lib/ai-client.ts";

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
