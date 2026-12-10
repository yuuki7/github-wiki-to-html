"use client";

import Conversation from "./Conversation";
import AiSurface from "./AiSurface";
import { useAiChat } from "./useAiChat";
import type { AiStrings } from "../../lib/i18n/ui.ts";
import { useFrameActions, useFrameState } from "../frame/FrameContext";

// The AI: one question form, answered by a small language
// model that runs entirely in the reader's browser, through
// Transformers.js. Conversation state lives in useAiChat; placement
// lives in the Frame so the box and its draft survive navigation.

export default function Ai({ strings }: { strings: AiStrings }) {
  const { placement, narrowScreen, actorRef } = useFrameState();
  const { setPlacement } = useFrameActions();
  const {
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
  } = useAiChat(strings, placement);

  return (
    <AiSurface
      placement={placement}
      setPlacement={setPlacement}
      narrowScreen={narrowScreen}
      actorRef={actorRef}
      labels={strings}
    >
      <Conversation
        messages={messages}
        status={status}
        mounted={mounted}
        busy={busy}
        draft={draftText}
        placeholder={strings.message}
        sendLabel={strings.send}
        userLabel={strings.user}
        assistantLabel={strings.assistant}
        logRef={logRef}
        inputRef={inputRef}
        onDraftChange={setDraftText}
        onSubmit={onSubmit}
        onInputKeyDown={onInputKeyDown}
      />
    </AiSurface>
  );
}
