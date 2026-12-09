"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef } from "react";
import { usePathname } from "next/navigation";
import { useMachine } from "@xstate/react";
import { frameMachine, placementOf } from "../../lib/frame/frame-machine";
import type { AiPlacement, AiStrings, SidebarMenuData } from "../../lib/types";
import { FrameContextProvider, type FrameActionsValue, type FrameStateValue } from "./FrameContext";
import FrameLayout from "./FrameLayout";
import { useFrameLayout } from "./useFrameLayout";

// Binds the frame state machine and browser layout readings
// to the shared controls that survive route transitions.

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

  return (
    <FrameContextProvider state={stateValue} actions={actionsValue}>
      <FrameLayout
        aiStrings={aiStrings}
        sidebarMenu={sidebarMenu}
        leftSidebarLabel={leftSidebarLabel}
        leftSidebarCloseLabel={leftSidebarCloseLabel}
        header={header}
        leftSidebar={leftSidebar}
        footer={footer}
        aiPanelRef={aiPanelRef}
        docked={docked}
        fullscreen={fullscreen}
        onLayout={onLayout}
        rowRef={rowRef}
        sidebarFits={sidebarFits}
      >
        {children}
      </FrameLayout>
    </FrameContextProvider>
  );
}
