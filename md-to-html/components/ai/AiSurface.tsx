"use client";

import type { ReactNode } from "react";
import { Maximize, Panda, PanelRight, PictureInPicture2, X } from "lucide-react";
import { Rnd } from "react-rnd";
import type { ActorRefFrom } from "xstate";
import type { frameMachine } from "../../lib/frame/frame-machine";
import type { AiPlacement, AiStrings } from "../../lib/types";
import { useFloatingWindow } from "./useFloatingWindow";

interface Props {
  placement: AiPlacement;
  setPlacement: (placement: AiPlacement) => void;
  narrowScreen: boolean;
  actorRef: ActorRefFrom<typeof frameMachine>;
  labels: Pick<AiStrings, "float" | "dock" | "fullscreen" | "minimize">;
  children: ReactNode;
}

// The chat surface knows its three forms — docked panel, floating window,
// full screen — but knows nothing about how the conversation is produced.
export default function AiSurface({
  placement,
  setPlacement,
  narrowScreen,
  actorRef,
  labels,
  children,
}: Props) {
  const {
    effectivePlacement,
    shownRect,
    dragStart,
    dragTo,
    dragStop,
    resizeStart,
    resizeTo,
    resizeStop,
  } = useFloatingWindow(actorRef, placement, narrowScreen);

  const controlButton = (label: string, next: AiPlacement, icon: ReactNode) => (
    <button
      type="button"
      className="cursor-pointer p-1 leading-none"
      aria-label={label}
      onClick={() => setPlacement(next)}
    >
      {icon}
    </button>
  );

  const heading = (controls: ReactNode) => (
    <div className="mb-3 grid touch-none grid-cols-[1fr_auto_1fr] items-center select-none">
      <h2 className="col-start-2 leading-none">
        <span className="sr-only">AI</span>
        <Panda className="block size-6" strokeWidth={1.75} aria-hidden />
      </h2>
      <div className="col-start-3 flex gap-1 justify-self-end">{controls}</div>
    </div>
  );

  const panel = (controls: ReactNode, className: string) => (
    <div data-ai-panel className={className}>
      {heading(controls)}
      {children}
    </div>
  );

  const control = (label: string, next: AiPlacement, Icon: typeof X) =>
    controlButton(label, next, <Icon className="block size-4" strokeWidth={1.75} aria-hidden />);

  const standingPanel = (): ReactNode => {
    if (effectivePlacement === "docked") {
      return panel(
        <>
          {control(labels.float, "floating", PictureInPicture2)}
          {control(labels.fullscreen, "fullscreen", Maximize)}
          {control(labels.minimize, "minimized", X)}
        </>,
        "flex h-full flex-col border-s border-gray-200 bg-white p-3",
      );
    }
    if (effectivePlacement === "fullscreen") {
      return panel(
        <>
          {control(labels.float, "floating", PictureInPicture2)}
          {!narrowScreen && control(labels.dock, "docked", PanelRight)}
          {control(labels.minimize, "minimized", X)}
        </>,
        "fixed inset-0 z-50 flex flex-col overflow-y-auto bg-white px-[max(0.75rem,calc((100%-65ch)/2))] py-3",
      );
    }
    if (effectivePlacement === "floating") {
      return (
        <div data-ai-frame className="pointer-events-none fixed inset-0 z-50">
          <Rnd
            className="pointer-events-auto flex touch-none flex-col rounded-2xl border border-gray-200 bg-white p-3 shadow-2xl animate-appear motion-reduce:animate-none"
            size={{ width: shownRect.width, height: shownRect.height }}
            position={{ x: shownRect.left, y: shownRect.top }}
            minWidth={260}
            minHeight={200}
            bounds="window"
            cancel="button, textarea, input, select, a, label, [data-role]"
            onDragStart={dragStart}
            onDrag={(_event, data) => {
              dragTo({ left: data.x, top: data.y });
            }}
            onDragStop={dragStop}
            onResizeStart={resizeStart}
            onResize={(_event, _direction, ref, _delta, position) => {
              resizeTo({
                left: position.x,
                top: position.y,
                width: ref.offsetWidth,
                height: ref.offsetHeight,
              });
            }}
            onResizeStop={resizeStop}
          >
            {heading(
              <>
                {!narrowScreen && control(labels.dock, "docked", PanelRight)}
                {control(labels.fullscreen, "fullscreen", Maximize)}
                {control(labels.minimize, "minimized", X)}
              </>,
            )}
            {children}
          </Rnd>
        </div>
      );
    }
    return null;
  };

  return <section>{standingPanel()}</section>;
}
