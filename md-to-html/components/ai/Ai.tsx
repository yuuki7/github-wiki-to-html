"use client";

import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import {
  loadHistory,
  saveHistory,
  UnsupportedError,
  WebLlmTransport,
} from "../../lib/ai-client";
import Conversation from "./Conversation";
import AiSurface from "./AiSurface";
import type { AiStrings } from "../../lib/types";
import { useFrame } from "../frame/Frame";

// The AI: one question form, answered by a small language
// model that runs entirely in the reader's browser, through
// WebLLM. Nothing is sent to a server. The conversation's
// state is the AI SDK's useChat, carried to the engine by the
// transport in lib/ai-client.ts; the engine and the
// conversation's mirror live there too.
//
// The box starts minimized: nothing of it stands on the page
// but its launcher. Opened on a wide screen it docks in the
// frame's right panel; from the dock it can be floated — the
// window, dragged by any empty part — and made the whole
// screen. On a narrow screen it opens as the floating window.
// The placement is the frame's state (see Frame), so the box
// and its draft survive navigation.

export default function Ai({ strings }: { strings: AiStrings }) {
  const { placement, setPlacement, narrowScreen } = useFrame();
  const [mounted, setMounted] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  const transportRef = useRef<WebLlmTransport | null>(null);
  if (transportRef.current === null) {
    transportRef.current = new WebLlmTransport();
  }
  const transport = transportRef.current;

  const {
    messages,
    sendMessage,
    setMessages,
    status: chatStatus,
  } = useChat({
    transport,
    messages: [],
    onError: (error) => {
      setStatus(
        error instanceof UnsupportedError || error.name === "UnsupportedError"
          ? strings.unsupported
          : strings.error,
      );
    },
  });
  const busy = chatStatus === "submitted" || chatStatus === "streaming";

  useEffect(() => {
    setMounted(true);
  }, []);

  // The engine's loading progress, and the article the
  // transport reads at the moment of asking.
  useEffect(() => {
    transport.onProgress = (progress, cached) => {
      setStatus(
        progress !== null && !cached
          ? `${strings.loading} ${Math.round(progress * 100)}%`
          : null,
      );
    };
    transport.articleText = () =>
      document.querySelector<HTMLElement>(".article__main")?.innerText ?? "";
  }, [transport, strings.loading]);

  // The restored conversation, loaded once the box stands.
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    const stored = loadHistory();
    if (stored.length > 0) setMessages(stored);
  }, [setMessages]);

  // The conversation's mirror, kept once an exchange settles.
  useEffect(() => {
    if (chatStatus === "ready" && messages.length > 0) {
      saveHistory(messages);
    }
  }, [messages, chatStatus]);

  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = logRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, placement]);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const question = draftText.trim();
    if (question === "" || busy) return;
    setDraftText("");
    setStatus(null);
    void sendMessage({ text: question });
  };

  // Enter sends; Shift+Enter makes a new line, and an Enter
  // that only confirms an input method conversion sends nothing.
  const onInputKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    if (event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (!busy && draftText.trim() !== "") {
      event.currentTarget.form?.requestSubmit();
    }
  };

  const conversation = (
    <Conversation
      messages={messages}
      status={status}
      mounted={mounted}
      busy={busy}
      draft={draftText}
      placeholder={strings.message}
      sendLabel={strings.send}
      logRef={logRef}
      onDraftChange={setDraftText}
      onSubmit={onSubmit}
      onInputKeyDown={onInputKeyDown}
    />
  );

  return (
    <AiSurface
      placement={placement}
      setPlacement={setPlacement}
      narrowScreen={narrowScreen}
    >
      {conversation}
    </AiSurface>
  );
}
