"use client";

import type { FormEvent, KeyboardEvent, RefObject } from "react";
import type { UIMessage } from "ai";
import { ArrowUp } from "lucide-react";
import { messageText } from "../../lib/ai/ai-client";

type Props = {
  messages: UIMessage[];
  status: string | null;
  mounted: boolean;
  busy: boolean;
  draft: string;
  placeholder: string;
  sendLabel: string;
  logRef: RefObject<HTMLDivElement | null>;
  onDraftChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onInputKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
};

// Conversation output and composer. Model state and transport stay
// in Ai; this component owns only the repeated transcript/form UI.
export default function Conversation({
  messages,
  status,
  mounted,
  busy,
  draft,
  placeholder,
  sendLabel,
  logRef,
  onDraftChange,
  onSubmit,
  onInputKeyDown,
}: Props) {
  return (
    <>
      <div className="ai-assistant__log">
        <div className="ai-assistant__log-view" ref={logRef}>
          {messages.map((message) => (
            <p
              key={message.id}
              className={`ai-assistant__message ai-assistant__message--${message.role}`}
            >
              {messageText(message)}
            </p>
          ))}
        </div>
      </div>
      <p className="ai-assistant__status" hidden={status === null}>
        {status}
      </p>
      {mounted && (
        <form className="ai-assistant__form" onSubmit={onSubmit}>
          <textarea
            className="ai-assistant__input"
            placeholder={placeholder}
            rows={1}
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={onInputKeyDown}
          />
          <button
            className="ai-assistant__send"
            type="submit"
            disabled={busy || draft.trim() === ""}
            aria-label={sendLabel}
          >
            <ArrowUp strokeWidth={2} aria-hidden />
          </button>
        </form>
      )}
    </>
  );
}
