"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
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

interface FrameValue {
  placement: AiPlacement;
  setPlacement: (placement: AiPlacement) => void;
  toggleAi: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  narrowScreen: boolean;
}

const FrameContext = createContext<FrameValue | null>(null);

export function useFrame(): FrameValue {
  const value = useContext(FrameContext);
  if (!value) throw new Error("useFrame outside the frame");
  return value;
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
  const [placement, setPlacement] = useState<AiPlacement>("minimized");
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

  const toggleAi = useCallback(() => {
    setPlacement((current) =>
      current === "minimized"
        ? window.matchMedia("(max-width: 60rem)").matches
          ? "floating"
          : "docked"
        : "minimized",
    );
  }, []);

  const value: FrameValue = {
    placement,
    setPlacement,
    toggleAi,
    drawerOpen,
    setDrawerOpen,
    narrowScreen,
  };

  return (
    <FrameContext.Provider value={value}>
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
                docked ? "dock-separator" : "dock-separator dock-separator--off"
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
    </FrameContext.Provider>
  );
}
