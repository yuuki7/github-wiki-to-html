"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import {
  Panel,
  PanelGroup,
  PanelResizeHandle,
  type ImperativePanelHandle,
} from "react-resizable-panels";
import type { AiStrings, SidebarMenuData } from "../../lib/types";
import Ai from "../ai/Ai";
import TocDrawer from "../toc/TocDrawer";

// The frame's shared state: the AI's placement and the
// sidebar drawer's openness, in one context the frame's own
// controls read — the article header's launcher and title
// button among them, which stand in the page the frame
// surrounds. The layouts render the frame once, and the
// framework's navigation keeps it standing while pages
// change, so this state is the reader's across pages.

export type AiPlacement = "minimized" | "docked" | "floating" | "fullscreen";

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

const widthStorageKey = "ai-column-width";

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
}: {
  className?: string | undefined;
  aiStrings: AiStrings;
  sidebarMenu: SidebarMenuData | null;
  leftSidebarLabel: string;
  leftSidebarCloseLabel: string;
  header: ReactNode;
  leftSidebar: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  const [placement, setPlacement] = useState<AiPlacement>("minimized");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [narrowScreen, setNarrowScreen] = useState(false);
  const [sidebarFits, setSidebarFits] = useState(false);
  const aiPanelRef = useRef<ImperativePanelHandle>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // The form the box stands in: the dock is a wide screen's
  // form, and on a narrow screen a docked box stands as the
  // floating window. Nothing is changed by the screen's
  // turning: the chosen form is only read through it.
  const effectivePlacement: AiPlacement =
    placement === "docked" && narrowScreen ? "floating" : placement;
  const docked = effectivePlacement === "docked";

  useEffect(() => {
    const query = window.matchMedia("(max-width: 60rem)");
    const update = () => setNarrowScreen(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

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

  // The dock panel follows the placement: expanded while
  // docked, collapsed otherwise. A first expansion takes the
  // reader's saved width, or the stylesheet's own — the whole
  // of the screen the article's measure leaves.
  useEffect(() => {
    const panel = aiPanelRef.current;
    if (!panel) return;
    if (docked) {
      if (panel.isCollapsed()) {
        const groupWidth =
          rowRef.current?.querySelector<HTMLElement>(".dock-row")
            ?.offsetWidth ?? window.innerWidth;
        const saved = Number(window.localStorage.getItem(widthStorageKey));
        if (Number.isFinite(saved) && saved > 0) {
          panel.resize((saved / groupWidth) * 100);
        } else {
          const probe = document.createElement("div");
          probe.style.cssText =
            "position: absolute; visibility: hidden; width: 74ch;";
          document.body.appendChild(probe);
          const fallback = window.innerWidth - probe.offsetWidth;
          probe.remove();
          panel.resize((Math.max(320, fallback) / groupWidth) * 100);
        }
      }
    } else if (!panel.isCollapsed()) {
      panel.collapse();
    }
  }, [docked]);

  const toggleAi = useCallback(() => {
    setPlacement((current) =>
      current === "minimized"
        ? window.matchMedia("(max-width: 60rem)").matches
          ? "floating"
          : "docked"
        : "minimized",
    );
  }, []);

  // The sidebar's return: docked, the panel takes the
  // sidebar's place — unless the panel is narrow enough that
  // the screen holds the sidebar at its own measure, the
  // article at its measure, and the panel at the reader's
  // width, with the page's gaps and margins besides: 107ch of
  // fixed measure in all, in the page's own font.
  const onLayout = useCallback((sizes: number[]) => {
    const row = rowRef.current?.querySelector<HTMLElement>(".dock-row");
    if (!row) return;
    const aiWidth = ((sizes[1] ?? 0) / 100) * row.offsetWidth;
    if (aiWidth > 0) {
      window.localStorage.setItem(widthStorageKey, String(aiWidth));
    }
    const probe = document.createElement("div");
    probe.style.cssText =
      "position: absolute; visibility: hidden; width: 107ch;";
    document.body.appendChild(probe);
    const fixed = probe.offsetWidth;
    probe.remove();
    setSidebarFits(aiWidth > 0 && aiWidth + fixed <= window.innerWidth);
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
