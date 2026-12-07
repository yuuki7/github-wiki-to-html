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
import { Group, Panel, Separator } from "react-resizable-panels";
import { framePlacementReducer } from "../../lib/frame/frame-placement";
import type { AiPlacement, AiStrings, SidebarMenuData } from "../../lib/types";
import Ai from "../ai/Ai";
import TocDrawer from "../toc/TocDrawer";
import { AI_PANEL_ID, useFrameLayout } from "./useFrameLayout";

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
  // leave it closed. The adjustment is made during render,
  // in the shape React prescribes for state that follows a
  // value from outside: the remembered path is the state,
  // and a path that differs from it closes the drawer as
  // the new page is drawn.
  const [stoodPathname, setStoodPathname] = useState(pathname);
  if (pathname !== stoodPathname) {
    setStoodPathname(pathname);
    setDrawerOpen(false);
  }

  // Leaving the dock on a wide screen takes the drawer with
  // it: the drawer's control stands only while the panel
  // does. On a narrow screen the drawer is that screen's own
  // furniture and is left alone. The same render adjustment
  // as above, keyed on the three values the rule reads.
  const [stoodDock, setStoodDock] = useState({
    docked,
    effectivePlacement,
    narrowScreen,
  });
  if (
    stoodDock.docked !== docked ||
    stoodDock.effectivePlacement !== effectivePlacement ||
    stoodDock.narrowScreen !== narrowScreen
  ) {
    setStoodDock({ docked, effectivePlacement, narrowScreen });
    if (!docked && effectivePlacement !== "fullscreen" && !narrowScreen) {
      setDrawerOpen(false);
    }
  }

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
              and scrolls each panel's inner box, which would
              make the sidebars' sticky positioning inert — a
              sticky box sticks only inside a scrolling
              ancestor. In its place the overflow is clipped,
              through the library's own style prop, which it
              composes over its defaults: a clip is not a
              scroll container, so the sidebars still stick,
              and it keeps the library's other gift — the
              panels can still shrink below their content, and
              wide content is still kept off the page. */}
            <Group
              className="dock-row"
              orientation="horizontal"
              onLayoutChange={onLayout}
              style={{ overflow: "clip" }}
            >
              <Panel
                className="dock-main"
                id="main"
                minSize="0%"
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
              <Separator
                className={
                  docked
                    ? "dock-separator"
                    : "dock-separator dock-separator--off"
                }
              />
              <Panel
                className="dock-ai"
                id={AI_PANEL_ID}
                panelRef={aiPanelRef}
                collapsible
                collapsedSize="0%"
                defaultSize="0%"
                minSize="15%"
                maxSize="90%"
                style={{ overflow: "clip" }}
              >
                <aside className="right-sidebar">
                  <Ai strings={aiStrings} />
                </aside>
              </Panel>
            </Group>
          </div>
          {footer}
        </div>
        <TocDrawer data={sidebarMenu} />
      </FrameActionsContext.Provider>
    </FrameStateContext.Provider>
  );
}
