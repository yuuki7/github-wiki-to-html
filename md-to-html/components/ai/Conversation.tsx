"use client";

import type { FormEvent, KeyboardEvent, RefObject } from "react";
import type { UIMessage } from "ai";
import { ArrowUp } from "lucide-react";
import { messageText } from "../../lib/ai/ai-client";

interface Props {
  messages: UIMessage[];
  status: string | null;
  mounted: boolean;
  busy: boolean;
  draft: string;
  placeholder: string;
  sendLabel: string;
  userLabel: string;
  assistantLabel: string;
  logRef: RefObject<HTMLDivElement | null>;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onDraftChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onInputKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
}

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
  userLabel,
  assistantLabel,
  logRef,
  inputRef,
  onDraftChange,
  onSubmit,
  onInputKeyDown,
}: Props) {
  // A change of speaker breathes: the gap before a message
  // whose side differs from the one before it is wide, and a
  // run on one side stays close.
  const gapBefore = (index: number): string => {
    if (index === 0) {
      return "";
    }
    return messages[index - 1]?.role === messages[index]?.role ? " mt-1" : " mt-4";
  };

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col">
        {/* A log, not a live region of its own: additions are
            announced politely, while the streamed text of an
            answer arriving in pieces is not re-announced. */}
        <div
          data-ai-log
          role="log"
          aria-relevant="additions"
          className="flex min-h-0 flex-col overflow-y-auto touch-pan-y"
          ref={logRef}
        >
          {messages.map((message, index) => (
            <p
              key={message.id}
              data-role={message.role}
              className={`m-0 max-w-[85%] cursor-text rounded-3xl px-4 py-2.5 wrap-anywhere whitespace-pre-wrap ${
                message.role === "user"
                  ? "self-end bg-sky-500 text-white"
                  : "self-start bg-gray-100 text-black"
              }${gapBefore(index)}`}
            >
              {/* The bubble's side and colour say the speaker to a
                  reader who sees them; this says it to one who does
                  not. */}
              <span className="sr-only">
                {message.role === "user" ? userLabel : assistantLabel}:{" "}
              </span>
              {messageText(message)}
            </p>
          ))}
        </div>
      </div>
      <p data-ai-status role="status" className="text-sm" hidden={status === null}>
        {status}
      </p>
      {mounted && (
        <form
          className="mt-2 flex touch-none items-end gap-2 rounded-3xl border border-gray-200 p-2 ps-4"
          onSubmit={onSubmit}
        >
          <textarea
            ref={inputRef}
            className="max-h-[8lh] min-w-0 flex-1 cursor-text resize-none overflow-y-auto border-0 bg-transparent py-1.5 text-sm outline-none field-sizing-content"
            placeholder={placeholder}
            aria-label={placeholder}
            rows={1}
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={onInputKeyDown}
          />
          <button
            className="size-8 flex-none cursor-pointer rounded-full bg-black/85 text-white disabled:cursor-default disabled:bg-gray-100 disabled:text-black/30"
            type="submit"
            disabled={busy || draft.trim() === ""}
            aria-label={sendLabel}
          >
            <ArrowUp className="m-auto block size-4" strokeWidth={2} aria-hidden />
          </button>
        </form>
      )}
    </>
  );
}
