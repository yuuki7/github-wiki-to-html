"use client";

import type { ReactNode } from "react";
import {
  Maximize,
  Panda,
  PanelRight,
  PictureInPicture2,
  X,
} from "lucide-react";
import { Rnd } from "react-rnd";
import type { AiPlacement, AiStrings } from "../../lib/types";
import { useFloatingWindow } from "./useFloatingWindow";

const iconProps = { strokeWidth: 1.75, "aria-hidden": true } as const;

type Props = {
  placement: AiPlacement;
  setPlacement: (placement: AiPlacement) => void;
  narrowScreen: boolean;
  labels: Pick<AiStrings, "float" | "dock" | "fullscreen" | "minimize">;
  children: ReactNode;
};

// The chat surface knows its three forms — docked panel, floating window,
// full screen — but knows nothing about how the conversation is produced.
export default function AiSurface({
  placement,
  setPlacement,
  narrowScreen,
  labels,
  children,
}: Props) {
  const { effectivePlacement, shownRect, dragTo, resizeTo } = useFloatingWindow(
    placement,
    narrowScreen,
    setPlacement,
  );

  const controlButton = (label: string, next: AiPlacement, icon: ReactNode) => (
    <button
      type="button"
      className="ai-assistant__control"
      aria-label={label}
      onClick={() => setPlacement(next)}
    >
      {icon}
    </button>
  );

  const heading = (controls: ReactNode) => (
    <div className="ai-assistant__heading">
      <h2 className="ai-assistant__title">
        <Panda {...iconProps} />
      </h2>
      <div className="ai-assistant__controls">{controls}</div>
    </div>
  );

  const panel = (controls: ReactNode) => (
    <div className="ai-assistant__panel">
      {heading(controls)}
      {children}
    </div>
  );

  return (
    <section className="ai-assistant">
      {effectivePlacement === "docked" ? (
        panel(
          <>
            {controlButton(
              labels.float,
              "floating",
              <PictureInPicture2 {...iconProps} />,
            )}
            {controlButton(
              labels.fullscreen,
              "fullscreen",
              <Maximize {...iconProps} />,
            )}
            {controlButton(labels.minimize, "minimized", <X {...iconProps} />)}
          </>,
        )
      ) : effectivePlacement === "fullscreen" ? (
        panel(
          <>
            {controlButton(
              labels.float,
              "floating",
              <PictureInPicture2 {...iconProps} />,
            )}
            {!narrowScreen &&
              controlButton(
                labels.dock,
                "docked",
                <PanelRight {...iconProps} />,
              )}
            {controlButton(labels.minimize, "minimized", <X {...iconProps} />)}
          </>,
        )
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
              dragTo({ left: data.x, top: data.y });
            }}
            onResize={(_event, _direction, ref, _delta, position) => {
              resizeTo({
                left: position.x,
                top: position.y,
                width: ref.offsetWidth,
                height: ref.offsetHeight,
              });
            }}
          >
            {heading(
              <>
                {!narrowScreen &&
                  controlButton(
                    labels.dock,
                    "docked",
                    <PanelRight {...iconProps} />,
                  )}
                {controlButton(
                  labels.fullscreen,
                  "fullscreen",
                  <Maximize {...iconProps} />,
                )}
                {controlButton(
                  labels.minimize,
                  "minimized",
                  <X {...iconProps} />,
                )}
              </>,
            )}
            {children}
          </Rnd>
        </div>
      ) : null}
    </section>
  );
}
