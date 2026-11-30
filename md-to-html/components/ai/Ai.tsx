"use client";

import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import {
  ArrowUp,
  Maximize,
  Panda,
  PanelRight,
  PictureInPicture2,
  X,
} from "lucide-react";
import { Rnd } from "react-rnd";
import {
  loadHistory,
  messageText,
  saveHistory,
  UnsupportedError,
  WebLlmTransport,
} from "../../lib/ai-client";
import type { AiStrings } from "../../lib/types";
import {
  dragWindow,
  emptyArrangement,
  resizeWindow,
  standingRect,
  takeSize,
  type ScreenKind,
  type WindowArrangement,
  type WindowRect,
} from "../../lib/window-arrangement";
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

const iconProps = { strokeWidth: 1.75, "aria-hidden": true } as const;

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
  });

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

  // The floating window's arrangement — the one place and the
  // one size (see lib/window-arrangement).
  const [arrangement, setArrangement] =
    useState<WindowArrangement>(emptyArrangement);
  const [viewport, setViewport] = useState<{
    width: number;
    height: number;
  } | null>(null);
  useEffect(() => {
    const update = () =>
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const screenKind: ScreenKind = narrowScreen ? "narrow" : "wide";
  const effectivePlacement =
    placement === "docked" && narrowScreen ? "floating" : placement;

  let shownRect: WindowRect = { left: 0, top: 0, width: 0, height: 0 };
  if (viewport !== null) {
    shownRect = standingRect(
      arrangement,
      viewport,
      screenKind,
      document.documentElement.dir === "rtl",
    );
  }

  // The standing takes the size, once, when the window stands.
  useEffect(() => {
    if (effectivePlacement !== "floating") return;
    setArrangement((previous) =>
      takeSize(
        previous,
        { width: window.innerWidth, height: window.innerHeight },
        screenKind,
      ),
    );
  });

  // A tap on the page while the window floats puts the window
  // away. A tap is a press that ends where it began, soon
  // after it began, with the page unmoved; a press on
  // something that acts is that thing's business, and a press
  // that began with the drawer's standing is the drawer's.
  useEffect(() => {
    if (effectivePlacement !== "floating") return;
    let tapStart: {
      x: number;
      y: number;
      scrollY: number;
      time: number;
    } | null = null;
    let menuStoodAtPress = false;
    const eligible = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      if (target.closest(".ai-assistant__window")) return false;
      if (target.closest(".sidebar-drawer__popup")) return false;
      if (
        target.closest(
          "a[href], button, input, textarea, select, summary, label",
        )
      ) {
        return false;
      }
      if (
        window.matchMedia("(max-width: 60rem)").matches &&
        !target.closest(".main, .header")
      ) {
        return false;
      }
      return true;
    };
    const onPointerDown = (event: PointerEvent) => {
      menuStoodAtPress = !!document.querySelector(".sidebar-drawer__popup");
      if (event.button !== 0 || !eligible(event.target)) {
        tapStart = null;
        return;
      }
      tapStart = {
        x: event.clientX,
        y: event.clientY,
        scrollY: window.scrollY,
        time: Date.now(),
      };
    };
    const onPointerUp = (event: PointerEvent) => {
      const start = tapStart;
      tapStart = null;
      if (!start || !eligible(event.target)) return;
      if (Date.now() - start.time > 500) return;
      if (Math.abs(event.clientX - start.x) > 10) return;
      if (Math.abs(event.clientY - start.y) > 10) return;
      if (window.scrollY !== start.scrollY) return;
      if (menuStoodAtPress) return;
      setPlacement("minimized");
    };
    const onPointerCancel = () => {
      tapStart = null;
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("pointerup", onPointerUp);
    document.addEventListener("pointercancel", onPointerCancel);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("pointercancel", onPointerCancel);
    };
  }, [effectivePlacement, setPlacement]);

  const controlButton = (
    label: string,
    onClick: () => void,
    icon: React.ReactNode,
  ) => (
    <button
      type="button"
      className="ai-assistant__control"
      aria-label={label}
      onClick={onClick}
    >
      {icon}
    </button>
  );

  const heading = (controls: React.ReactNode) => (
    <div className="ai-assistant__heading">
      <h2 className="ai-assistant__title">
        <Panda {...iconProps} />
      </h2>
      <div className="ai-assistant__controls">{controls}</div>
    </div>
  );

  const conversation = (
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
            placeholder={strings.message}
            rows={1}
            value={draftText}
            onChange={(event) => setDraftText(event.target.value)}
            onKeyDown={onInputKeyDown}
          />
          <button
            className="ai-assistant__send"
            type="submit"
            disabled={busy || draftText.trim() === ""}
            aria-label={strings.send}
          >
            <ArrowUp strokeWidth={2} aria-hidden />
          </button>
        </form>
      )}
    </>
  );

  return (
    <section className="ai-assistant">
      {effectivePlacement === "docked" ||
      effectivePlacement === "fullscreen" ? (
        <div className="ai-assistant__panel">
          {heading(
            <>
              {controlButton(
                "Float",
                () => setPlacement("floating"),
                <PictureInPicture2 {...iconProps} />,
              )}
              {effectivePlacement === "docked"
                ? controlButton(
                    "Full screen",
                    () => setPlacement("fullscreen"),
                    <Maximize {...iconProps} />,
                  )
                : !narrowScreen &&
                  controlButton(
                    "Dock",
                    () => setPlacement("docked"),
                    <PanelRight {...iconProps} />,
                  )}
              {controlButton(
                "Minimize",
                () => setPlacement("minimized"),
                <X {...iconProps} />,
              )}
            </>,
          )}
          {conversation}
        </div>
      ) : effectivePlacement === "floating" ? (
        <div className="ai-assistant__window-frame">
          <Rnd
            className="ai-assistant__window"
            style={{ display: "flex" }}
            size={{ width: shownRect.width, height: shownRect.height }}
            position={{ x: shownRect.left, y: shownRect.top }}
            minWidth={260}
            minHeight={200}
            bounds="window"
            cancel="button, textarea, input, select, a, label, .ai-assistant__message"
            onDrag={(_event, data) => {
              setArrangement((previous) =>
                dragWindow(previous, { left: data.x, top: data.y }),
              );
            }}
            onResize={(_event, _direction, ref, _delta, position) => {
              setArrangement((previous) =>
                resizeWindow(previous, {
                  left: position.x,
                  top: position.y,
                  width: ref.offsetWidth,
                  height: ref.offsetHeight,
                }),
              );
            }}
          >
            {heading(
              <>
                {!narrowScreen &&
                  controlButton(
                    "Dock",
                    () => setPlacement("docked"),
                    <PanelRight {...iconProps} />,
                  )}
                {controlButton(
                  "Full screen",
                  () => setPlacement("fullscreen"),
                  <Maximize {...iconProps} />,
                )}
                {controlButton(
                  "Minimize",
                  () => setPlacement("minimized"),
                  <X {...iconProps} />,
                )}
              </>,
            )}
            {conversation}
          </Rnd>
        </div>
      ) : null}
    </section>
  );
}
