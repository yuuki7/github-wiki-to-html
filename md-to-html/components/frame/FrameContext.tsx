"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { ActorRefFrom } from "xstate";
import type { AiPlacement } from "../../lib/frame/frame-machine.ts";
import type { frameMachine } from "../../lib/frame/frame-machine";

// Keep commands separate from the snapshot so each consumer
// depends on the narrowest frame contract it needs.
export interface FrameStateValue {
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

export interface FrameActionsValue {
  setPlacement: (placement: AiPlacement) => void;
  toggleAi: () => void;
  setDrawerOpen: (open: boolean) => void;
}

const FrameStateContext = createContext<FrameStateValue | null>(null);
const FrameActionsContext = createContext<FrameActionsValue | null>(null);

export function FrameContextProvider({
  state,
  actions,
  children,
}: {
  state: FrameStateValue;
  actions: FrameActionsValue;
  children: ReactNode;
}) {
  return (
    <FrameStateContext.Provider value={state}>
      <FrameActionsContext.Provider value={actions}>{children}</FrameActionsContext.Provider>
    </FrameStateContext.Provider>
  );
}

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
