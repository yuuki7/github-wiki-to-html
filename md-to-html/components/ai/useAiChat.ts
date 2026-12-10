"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useChat } from "@ai-sdk/react";
import { TransformersTransport, loadHistory, saveHistory } from "../../lib/ai/ai-client";
import { shouldFocusComposer } from "../../lib/frame/composer-focus";
import type { AiPlacement } from "../../lib/frame/frame-machine.ts";
import type { AiStrings } from "../../lib/i18n/ui.ts";

// Owns the chat session, transport wiring, history persistence,
// and input/scroll handlers for the AI assistant.
export const useAiChat = (strings: AiStrings, placement: AiPlacement) => {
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
  // The setter is deliberately absent: the slot is the
  // create-once idiom, not state that ever changes.
  const [transport] = useState(() => new TransformersTransport());

  // The error text, read at the moment of the error: the frame
  // outlives a navigation to another language, so the strings the
  // hook was created with are not necessarily the current ones.
  const errorText = useRef(strings.error);
  useEffect(() => {
    errorText.current = strings.error;
  }, [strings.error]);

  const {
    messages,
    sendMessage,
    setMessages,
    status: chatStatus,
  } = useChat({
    transport,
    messages: [],
    onError: () => {
      setStatus(errorText.current);
    },
  });
  const busy = chatStatus === "submitted" || chatStatus === "streaming";

  useEffect(() => {
    transport.setHandlers({
      onProgress: (progress) => {
        setStatus(progress === null ? null : `${strings.loading} ${Math.round(progress * 100)}%`);
      },
      articleText: () => document.querySelector<HTMLElement>(".prose")?.innerText ?? "",
    });
  }, [transport, strings.loading]);

  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current) {
      return;
    }
    restoredRef.current = true;
    const stored = loadHistory();
    if (stored.length > 0) {
      setMessages(stored);
    }
  }, [setMessages]);

  useEffect(() => {
    if (chatStatus === "ready" && messages.length > 0) {
      saveHistory(messages);
    }
  }, [messages, chatStatus]);

  // Opening the assistant puts the cursor in the composer, when it
  // should (see lib/frame/composer-focus.ts): the reader opened it
  // to type. The focus does not scroll the page under the panel.
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const previousPlacement = useRef<AiPlacement>(placement);
  useEffect(() => {
    const focus = shouldFocusComposer(
      previousPlacement.current,
      placement,
      window.matchMedia("(pointer: coarse)").matches,
    );
    previousPlacement.current = placement;
    if (focus) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [placement]);

  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = logRef.current;
    if (element) {
      element.scrollTop = element.scrollHeight;
    }
    // Messages and placement are deliberate re-run triggers:
    // the body reads neither, but a new message or a placement
    // change is exactly when the log scrolls to its end.
  }, [messages, placement]);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const question = draftText.trim();
    if (question === "" || busy) {
      return;
    }
    setDraftText("");
    setStatus(null);
    void sendMessage({ text: question });
  };

  // Enter sends; Shift+Enter makes a new line, and an Enter
  // that only confirms an input method conversion sends nothing.
  const onInputKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey) {
      return;
    }
    if (event.nativeEvent.isComposing) {
      return;
    }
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
    inputRef,
    onSubmit,
    onInputKeyDown,
  };
};
