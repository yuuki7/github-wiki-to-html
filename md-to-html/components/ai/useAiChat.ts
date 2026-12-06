"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useChat } from "@ai-sdk/react";
import {
  loadHistory,
  saveHistory,
  UnsupportedError,
  WebLlmTransport,
} from "../../lib/ai/ai-client";
import type { AiPlacement, AiStrings } from "../../lib/types";

// Owns the chat session, transport wiring, history persistence,
// and input/scroll handlers for the AI assistant.
export function useAiChat(strings: AiStrings, placement: AiPlacement) {
  // False on the server and through hydration, true once the
  // page stands in the browser: the store's server snapshot is
  // what carries the difference, so no effect is needed.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [status, setStatus] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  // One transport for the session's life, made once with the
  // state itself rather than written into a ref during render.
  const [transport] = useState(() => new WebLlmTransport());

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
    transport.setHandlers({
      onProgress: (progress, cached) => {
        setStatus(
          progress !== null && !cached
            ? `${strings.loading} ${Math.round(progress * 100)}%`
            : null,
        );
      },
      articleText: () =>
        document.querySelector<HTMLElement>(".article__main")?.innerText ?? "",
    });
  }, [transport, strings.loading]);

  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    const stored = loadHistory();
    if (stored.length > 0) setMessages(stored);
  }, [setMessages]);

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

  return {
    mounted,
    messages,
    status,
    busy,
    draftText,
    setDraftText,
    logRef,
    onSubmit,
    onInputKeyDown,
  };
}
