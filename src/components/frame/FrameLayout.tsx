"use client";

import type { ReactNode, RefObject } from "react";
import {
  Group,
  Panel,
  Separator,
  type Layout,
  type PanelImperativeHandle,
} from "react-resizable-panels";
import type { AiStrings } from "../../i18n/ui.ts";
import type { SidebarMenuData } from "../../view/sidebar-menu.ts";
import Ai from "../ai/Ai";
import AiErrorBoundary from "../ai/AiErrorBoundary";
import SidebarMenu from "../sidebar/SidebarMenu";
import TocDrawer from "../toc/TocDrawer";
import { AI_PANEL_ID } from "./frame-constants";

interface FrameLayoutProps {
  aiStrings: AiStrings;
  sidebarMenu: SidebarMenuData | null;
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
  aiPanelRef: RefObject<PanelImperativeHandle | null>;
  docked: boolean;
  fullscreen: boolean;
  onLayout: (layout: Layout) => void;
  rowRef: RefObject<HTMLDivElement | null>;
  sidebarFits: boolean;
}

// The row's three columns: sidebar, article measure, and a balancing third,
// so the article stands centred. While the AI panel stands the third goes;
// the first is the sidebar's measure if it fits, a share of the rest if not.
const rowColumns = (docked: boolean, sidebarFits: boolean): string => {
  if (!docked) {
    return "grid-cols-[minmax(0,1fr)_minmax(0,65ch)_minmax(0,1fr)]";
  }
  return sidebarFits
    ? "grid-cols-[minmax(33ch,1fr)_minmax(0,65ch)_0px]"
    : "grid-cols-[minmax(0,1fr)_minmax(0,65ch)_0px]";
};

// The frame controller owns machine state and the context that
// consumers read. This component owns only the concrete panel
// and grid arrangement, keeping layout markup out of that controller.
export default function FrameLayout({
  aiStrings,
  sidebarMenu,
  header,
  footer,
  children,
  aiPanelRef,
  docked,
  fullscreen,
  onLayout,
  rowRef,
  sidebarFits,
}: FrameLayoutProps) {
  return (
    <>
      <div className="flex min-h-dvh flex-col gap-6 px-4">
        {/* While the assistant fills the screen the page's
            own regions go; the wrappers carry that as a
            class, so the regions themselves stay mounted. */}
        <div className={fullscreen ? "hidden" : "contents"}>{header}</div>
        <div ref={rowRef} className="flex min-h-0 min-w-0 flex-1">
          {/* The library scrolls each panel's inner box, making the sidebars' sticky positioning
              inert. Clipping overflow instead, through its style prop over its defaults, keeps
              them sticky; panels still shrink below their content, wide content off the page. */}
          <Group
            className="min-w-0 flex-1"
            orientation="horizontal"
            onLayoutChange={onLayout}
            style={{ overflow: "clip" }}
          >
            <Panel id="main" minSize="0%" style={{ overflow: "clip" }}>
              <div
                className={`grid h-full gap-8 max-md:grid-cols-[minmax(0,1fr)] ${rowColumns(docked, sidebarFits)}${fullscreen ? " hidden" : ""}`}
              >
                <aside
                  className={[
                    "sticky top-6 w-fit max-w-[33ch] self-start justify-self-end max-md:hidden",
                    docked && !sidebarFits ? "hidden" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {sidebarMenu && <SidebarMenu data={sidebarMenu} />}
                </aside>
                <main
                  id="main-content"
                  tabIndex={-1}
                  className="col-start-2 min-w-0 max-md:col-start-1"
                >
                  {children}
                </main>
              </div>
            </Panel>
            <Separator
              className={
                docked
                  ? "w-3 shrink-0 cursor-ew-resize touch-none hover:bg-black/10 focus-visible:bg-black/10 focus-visible:outline-none"
                  : "hidden"
              }
            />
            <Panel
              id={AI_PANEL_ID}
              panelRef={aiPanelRef}
              collapsible
              collapsedSize="0%"
              defaultSize="0%"
              minSize="15%"
              maxSize="90%"
              style={{ overflow: "clip" }}
            >
              <aside className="sticky top-0 h-dvh">
                <AiErrorBoundary fallback={aiStrings.error} retryLabel={aiStrings.retry}>
                  <Ai strings={aiStrings} />
                </AiErrorBoundary>
              </aside>
            </Panel>
          </Group>
        </div>
        <div className={fullscreen ? "hidden" : "contents"}>{footer}</div>
      </div>
      <TocDrawer data={sidebarMenu} />
    </>
  );
}
