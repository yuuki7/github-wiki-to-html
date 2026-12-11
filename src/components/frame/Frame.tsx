"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef } from "react";
import { usePathname } from "next/navigation";
import { useMachine } from "@xstate/react";
import { frameMachine, placementOf } from "../../frame/frame-machine";
import type { AiPlacement } from "../../frame/frame-machine.ts";
import type { AiStrings } from "../../i18n/ui.ts";
import type { SidebarMenuData } from "../../view/sidebar-menu.ts";
import { FrameContextProvider, type FrameActionsValue, type FrameStateValue } from "./FrameContext";
import FrameLayout from "./FrameLayout";
import { useFrameLayout } from "./useFrameLayout";

// Binds the frame state machine and browser layout readings
// to the shared controls that survive route transitions.

interface FrameProps {
  aiStrings: AiStrings;
  sidebarMenu: SidebarMenuData | null;
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}

export default function Frame({ aiStrings, sidebarMenu, header, footer, children }: FrameProps) {
  const [snapshot, send, actorRef] = useMachine(frameMachine);
  const placement = placementOf(snapshot.value);
  const { drawerOpen } = snapshot.context;
  const pathname = usePathname();
  const { aiPanelRef, docked, effectivePlacement, narrowScreen, onLayout, rowRef, sidebarFits } =
    useFrameLayout(actorRef);

  // A navigation closes the drawer, as a full load would leave it closed; the
  // machine is told as the path changes (remembered, so the first standing tells
  // nothing). The rules keyed on the dock's standing are the machine's.
  const stoodPathname = useRef(pathname);
  useEffect(() => {
    if (stoodPathname.current === pathname) {
      return;
    }
    stoodPathname.current = pathname;
    send({ type: "navigation" });
  }, [pathname, send]);

  const fullscreen = effectivePlacement === "fullscreen";
  // The sidebar stands in the layout on a wide screen, and beside a docked panel
  // only while it leaves room; elsewhere the menu is the drawer, controlled by
  // the article title's toggle.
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
        header={header}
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
