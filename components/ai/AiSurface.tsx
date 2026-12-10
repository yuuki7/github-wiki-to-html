"use client";

import type { ReactNode } from "react";
import { Maximize, Panda, PanelRight, PictureInPicture2, X } from "lucide-react";
import { Rnd } from "react-rnd";
import type { ActorRefFrom } from "xstate";
import type { frameMachine } from "../../lib/frame/frame-machine";
import type { AiPlacement } from "../../lib/frame/frame-machine.ts";
import type { AiStrings } from "../../lib/i18n/ui.ts";
import { useFloatingWindow } from "./useFloatingWindow";

interface Props {
  placement: AiPlacement;
  setPlacement: (placement: AiPlacement) => void;
  narrowScreen: boolean;
  actorRef: ActorRefFrom<typeof frameMachine>;
  labels: Pick<AiStrings, "float" | "dock" | "fullscreen" | "minimize">;
  children: ReactNode;
}

// One control in the panel's heading: a button that moves the
// assistant to another placement.
const Control = ({
  label,
  target,
  onSelect,
  children,
}: {
  label: string;
  target: AiPlacement;
  onSelect: (placement: AiPlacement) => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    className="cursor-pointer p-1 leading-none"
    aria-label={label}
    onClick={() => onSelect(target)}
  >
    {children}
  </button>
);

const icon = (Icon: typeof X): ReactNode => (
  <Icon className="block size-4" strokeWidth={1.75} aria-hidden />
);

// The panel's heading: the panda, and the controls at its end.
const Heading = ({ controls }: { controls: ReactNode }) => (
  <div className="mb-3 grid touch-none grid-cols-[1fr_auto_1fr] items-center select-none">
    <h2 className="col-start-2 leading-none">
      <span className="sr-only">AI</span>
      <Panda className="block size-6" strokeWidth={1.75} aria-hidden />
    </h2>
    <div className="col-start-3 flex gap-1 justify-self-end">{controls}</div>
  </div>
);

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

  // Each control by the placement it moves to; a form shows the
  // ones that make sense from where it stands.
  const controls: Record<"float" | "dock" | "fullscreen" | "minimize", ReactNode> = {
    float: (
      <Control label={labels.float} target="floating" onSelect={setPlacement}>
        {icon(PictureInPicture2)}
      </Control>
    ),
    dock: (
      <Control label={labels.dock} target="docked" onSelect={setPlacement}>
        {icon(PanelRight)}
      </Control>
    ),
    fullscreen: (
      <Control label={labels.fullscreen} target="fullscreen" onSelect={setPlacement}>
        {icon(Maximize)}
      </Control>
    ),
    minimize: (
      <Control label={labels.minimize} target="minimized" onSelect={setPlacement}>
        {icon(X)}
      </Control>
    ),
  };

  const panel = (headingControls: ReactNode, className: string) => (
    <div data-ai-panel className={className}>
      <Heading controls={headingControls} />
      {children}
    </div>
  );

  const standingPanel = (): ReactNode => {
    switch (effectivePlacement) {
      case "docked":
        return panel(
          <>
            {controls.float}
            {controls.fullscreen}
            {controls.minimize}
          </>,
          "flex h-full flex-col border-s border-gray-200 bg-white p-3",
        );
      case "fullscreen":
        return panel(
          <>
            {controls.float}
            {!narrowScreen && controls.dock}
            {controls.minimize}
          </>,
          "fixed inset-0 z-50 flex flex-col overflow-y-auto bg-white px-[max(0.75rem,calc((100%-65ch)/2))] py-3",
        );
      case "floating":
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
              <Heading
                controls={
                  <>
                    {!narrowScreen && controls.dock}
                    {controls.fullscreen}
                    {controls.minimize}
                  </>
                }
              />
              {children}
            </Rnd>
          </div>
        );
      default:
        // Minimized: the launcher is the only AI on the page.
        return null;
    }
  };

  return <section>{standingPanel()}</section>;
}
