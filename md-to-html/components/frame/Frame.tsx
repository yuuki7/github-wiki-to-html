"use client";

import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { usePathname } from "next/navigation";
import { useMachine } from "@xstate/react";
import type { ActorRefFrom } from "xstate";
import { Group, Panel, Separator } from "react-resizable-panels";
import { frameMachine, placementOf } from "../../lib/frame/frame-machine";
import type { AiPlacement, AiStrings, SidebarMenuData } from "../../lib/types";
import Ai from "../ai/Ai";
import TocDrawer from "../toc/TocDrawer";
import { AI_PANEL_ID, useFrameLayout } from "./useFrameLayout";

// The frame's shared state: the AI's placement and the
// sidebar drawer's openness, in one context the frame's own
// controls read — the article header's launcher and title
// button among them, which stand in the page the frame
// surrounds. The state itself lives in the frame's machine
// (lib/frame/frame-machine); the context carries its
// readings, its actions, and the actor itself, for the
// bindings that feed the machine events the actions don't
// name — the floating window's gestures — and read the
// context the readings don't carry — its arrangement. The
// layouts render the frame once, and the framework's
// navigation keeps it standing while pages change, so
// this state is the reader's across pages.

export type { AiPlacement } from "../../lib/types";

interface FrameStateValue {
  placement: AiPlacement;
  drawerOpen: boolean;
  narrowScreen: boolean;
  actorRef: ActorRefFrom<typeof frameMachine>;
  // The contents toggle at the article's title stands only
  // where the menu has no place in the layout: a page with
  // no menu has nothing for it to open, and where the
  // sidebar itself stands the menu needs no toggle.
  tocToggleShown: boolean;
}

interface FrameActionsValue {
  setPlacement: (placement: AiPlacement) => void;
  toggleAi: () => void;
  setDrawerOpen: (open: boolean) => void;
}

const FrameStateContext = createContext<FrameStateValue | null>(null);
const FrameActionsContext = createContext<FrameActionsValue | null>(null);

export const useFrameState = (): FrameStateValue => {
  const value = useContext(FrameStateContext);
  if (!value) {
    throw new Error("useFrameState outside the frame");
  }
  return value;
};

export const useFrameActions = (): FrameActionsValue => {
  const value = useContext(FrameActionsContext);
  if (!value) {
    throw new Error("useFrameActions outside the frame");
  }
  return value;
};

export const useFrame = (): FrameStateValue & FrameActionsValue => {
  const state = useFrameState();
  const actions = useFrameActions();
  return useMemo(() => ({ ...state, ...actions }), [state, actions]);
};

interface FrameProps {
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
  aiStrings,
  sidebarMenu,
  leftSidebarLabel,
  leftSidebarCloseLabel,
  header,
  leftSidebar,
  footer,
  children,
}: FrameProps) {
  const [snapshot, send, actorRef] = useMachine(frameMachine);
  const placement = placementOf(snapshot.value);
  const { drawerOpen } = snapshot.context;
  const pathname = usePathname();
  const { aiPanelRef, docked, effectivePlacement, narrowScreen, onLayout, rowRef, sidebarFits } =
    useFrameLayout(actorRef);

  // A navigation closes the drawer, as a full load would
  // leave it closed; the machine is told as the path
  // changes. The path last told of is remembered here, so
  // the frame's first standing tells it nothing. The rules
  // that keyed on the dock's standing — leaving it on a
  // wide screen takes the drawer with it, fullscreen
  // leaves it, a narrow screen's drawer is its own
  // furniture — are the machine's, on its transitions.
  const stoodPathname = useRef(pathname);
  useEffect(() => {
    if (stoodPathname.current === pathname) {
      return;
    }
    stoodPathname.current = pathname;
    send({ type: "navigation" });
  }, [pathname, send]);

  const fullscreen = effectivePlacement === "fullscreen";
  // The sidebar stands in the layout on a wide screen, and
  // beside a docked panel only while the panel leaves it
  // room; everywhere else the menu is the frame's drawer,
  // and the article title's toggle is its control.
  const sidebarStands = !narrowScreen && (!docked || sidebarFits);
  const tocToggleShown = sidebarMenu !== null && !sidebarStands;

  const setPlacement = useCallback(
    (next: AiPlacement) => {
      send({ type: "placement.set", placement: next });
    },
    [send],
  );

  const toggleAi = useCallback(() => {
    send({ type: "placement.toggle" });
  }, [send]);

  const setDrawerOpen = useCallback(
    (open: boolean) => {
      send({ type: "drawer.set", open });
    },
    [send],
  );

  const stateValue = useMemo<FrameStateValue>(
    () => ({ placement, drawerOpen, narrowScreen, actorRef, tocToggleShown }),
    [placement, drawerOpen, narrowScreen, actorRef, tocToggleShown],
  );

  const actionsValue = useMemo<FrameActionsValue>(
    () => ({ setPlacement, toggleAi, setDrawerOpen }),
    [setPlacement, toggleAi, setDrawerOpen],
  );

  let rowColumns = "grid-cols-[1fr_minmax(0,65ch)_1fr]";
  if (docked) {
    rowColumns = sidebarFits
      ? "grid-cols-[minmax(33ch,1fr)_minmax(0,65ch)_0px]"
      : "grid-cols-[1fr_minmax(0,65ch)_0px]";
  }

  return (
    <FrameStateContext.Provider value={stateValue}>
      <FrameActionsContext.Provider value={actionsValue}>
        <div className="flex min-h-dvh flex-col gap-6 px-4">
          {/* While the assistant fills the screen the page's
              own regions go; the wrappers carry that as a
              class, so the regions themselves stay mounted. */}
          <div className={fullscreen ? "hidden" : "contents"}>{header}</div>
          <div ref={rowRef} className="flex min-h-0 min-w-0 flex-1">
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
              className="min-w-0 flex-1"
              orientation="horizontal"
              onLayoutChange={onLayout}
              style={{ overflow: "clip" }}
            >
              <Panel id="main" minSize="0%" style={{ overflow: "clip" }}>
                {/* The row's three columns: the sidebar's, the
                    article's own measure, and a third that
                    balances the first, so the article stands
                    centred on the page. While the panel
                    stands the third column goes — the article
                    stands against the panel instead — and the
                    first is the sidebar's measure when the
                    sidebar fits, a share of what is left when
                    it does not. On a narrow screen the row is
                    one column and the sidebar is the drawer. */}
                <div
                  className={`grid h-full gap-8 max-md:grid-cols-[minmax(0,1fr)] ${rowColumns}${fullscreen ? " hidden" : ""}`}
                >
                  <aside
                    className={[
                      "sticky top-6 w-fit max-w-[33ch] self-start justify-self-end max-md:hidden",
                      docked && !sidebarFits ? "hidden" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    data-contents-label={leftSidebarLabel}
                    data-close-label={leftSidebarCloseLabel}
                  >
                    {leftSidebar}
                  </aside>
                  <main className="col-start-2 min-w-0 max-md:col-start-1">{children}</main>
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
                  <Ai strings={aiStrings} />
                </aside>
              </Panel>
            </Group>
          </div>
          <div className={fullscreen ? "hidden" : "contents"}>{footer}</div>
        </div>
        <TocDrawer data={sidebarMenu} />
      </FrameActionsContext.Provider>
    </FrameStateContext.Provider>
  );
}
