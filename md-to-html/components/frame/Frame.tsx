"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { framePlacementReducer } from "../../lib/frame-placement";
import type { AiPlacement, AiStrings, SidebarMenuData } from "../../lib/types";
import Ai from "../ai/Ai";
import TocDrawer from "../toc/TocDrawer";
import { useFrameLayout } from "./useFrameLayout";

// The frame's shared state: the AI's placement and the
// sidebar drawer's openness, in one context the frame's own
// controls read — the article header's launcher and title
// button among them, which stand in the page the frame
// surrounds. The layouts render the frame once, and the
// framework's navigation keeps it standing while pages
// change, so this state is the reader's across pages.

export type { AiPlacement } from "../../lib/types";

interface FrameStateValue {
  placement: AiPlacement;
  drawerOpen: boolean;
  narrowScreen: boolean;
}

interface FrameActionsValue {
  setPlacement: (placement: AiPlacement) => void;
  toggleAi: () => void;
  setDrawerOpen: (open: boolean) => void;
}

const FrameStateContext = createContext<FrameStateValue | null>(null);
const FrameActionsContext = createContext<FrameActionsValue | null>(null);

export function useFrameState(): FrameStateValue {
  const value = useContext(FrameStateContext);
  if (!value) throw new Error("useFrameState outside the frame");
  return value;
}

export function useFrameActions(): FrameActionsValue {
  const value = useContext(FrameActionsContext);
  if (!value) throw new Error("useFrameActions outside the frame");
  return value;
}

export function useFrame(): FrameStateValue & FrameActionsValue {
  return { ...useFrameState(), ...useFrameActions() };
}

interface FrameProps {
  className?: string | undefined;
  aiStrings: AiStrings;
  sidebarMenu: SidebarMenuData | null;
  leftSidebarLabel: string;
  leftSidebarCloseLabel: string;
  header: ReactNode;
  leftSidebar: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}

export default function Frame({
  className,
  aiStrings,
  sidebarMenu,
  leftSidebarLabel,
  leftSidebarCloseLabel,
  header,
  leftSidebar,
  footer,
  children,
}: FrameProps) {
  const [placement, dispatchPlacement] = useReducer(
    framePlacementReducer,
    "minimized",
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();
  const {
    aiPanelRef,
    docked,
    effectivePlacement,
    narrowScreen,
    onLayout,
    rowRef,
    sidebarFits,
  } = useFrameLayout(placement);

  // A navigation closes the drawer, as a full load would
  // leave it closed.
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Leaving the dock on a wide screen takes the drawer with
  // it: the drawer's control stands only while the panel
  // does. On a narrow screen the drawer is that screen's own
  // furniture and is left alone.
  useEffect(() => {
    if (!docked && effectivePlacement !== "fullscreen" && !narrowScreen) {
      setDrawerOpen(false);
    }
  }, [docked, effectivePlacement, narrowScreen]);

  useEffect(() => {
    document.body.classList.toggle(
      "ai-fullscreen",
      effectivePlacement === "fullscreen",
    );
    return () => document.body.classList.remove("ai-fullscreen");
  }, [effectivePlacement]);

  const setPlacement = useCallback((next: AiPlacement) => {
    dispatchPlacement({ type: "set", placement: next });
  }, []);

  const toggleAi = useCallback(() => {
    dispatchPlacement({ type: "toggle", narrowScreen });
  }, [narrowScreen]);

  const stateValue = useMemo<FrameStateValue>(
    () => ({ placement, drawerOpen, narrowScreen }),
    [placement, drawerOpen, narrowScreen],
  );

  const actionsValue = useMemo<FrameActionsValue>(
    () => ({ setPlacement, toggleAi, setDrawerOpen }),
    [setPlacement, toggleAi],
  );

  return (
    <FrameStateContext.Provider value={stateValue}>
      <FrameActionsContext.Provider value={actionsValue}>
        <div
          className={
            "page-root" +
            (className ? ` ${className}` : "") +
            (docked ? " page-root--docked" : "") +
            (docked && sidebarFits ? " page-root--with-sidebar" : "")
          }
        >
          {header}
          <div ref={rowRef} className="dock-wrap">
            {/* The panel library hides overflow on the group
              and each panel, which would make the sidebars'
              sticky positioning inert — a sticky box sticks
              only inside a scrolling ancestor. In its place
              the overflow is clipped, through the library's
              own style prop, which it composes over its
              defaults: a clip is not a scroll container, so
              the sidebars still stick, and it keeps the
              library's other gift — the panels can still
              shrink below their content, and wide content
              is still kept off the page. */}
            <PanelGroup
              className="dock-row"
              direction="horizontal"
              onLayout={onLayout}
              style={{ overflow: "clip" }}
            >
              <Panel
                className="dock-main"
                minSize={0}
                style={{ overflow: "clip" }}
              >
                <div className="middle-row">
                  <aside
                    className="left-sidebar"
                    data-contents-label={leftSidebarLabel}
                    data-close-label={leftSidebarCloseLabel}
                  >
                    {leftSidebar}
                  </aside>
                  <main className="main">{children}</main>
                </div>
              </Panel>
              <PanelResizeHandle
                className={
                  docked
                    ? "dock-separator"
                    : "dock-separator dock-separator--off"
                }
              />
              <Panel
                className="dock-ai"
                ref={aiPanelRef}
                collapsible
                collapsedSize={0}
                defaultSize={0}
                minSize={15}
                maxSize={90}
                style={{ overflow: "clip" }}
              >
                <aside className="right-sidebar">
                  <Ai strings={aiStrings} />
                </aside>
              </Panel>
            </PanelGroup>
          </div>
          {footer}
        </div>
        <TocDrawer data={sidebarMenu} />
      </FrameActionsContext.Provider>
    </FrameStateContext.Provider>
  );
}
