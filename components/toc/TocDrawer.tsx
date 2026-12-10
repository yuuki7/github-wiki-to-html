"use client";

import { Drawer } from "@base-ui/react/drawer";
import { X } from "lucide-react";
import type { SidebarMenuData } from "../../lib/view/sidebar-menu.ts";
import { useFrame } from "../frame/FrameContext";
import { useDocumentDirection } from "../hooks/useDocumentDirection";
import SidebarMenu from "../sidebar/SidebarMenu";

// The left sidebar's menu as a drawer: the panel that stands
// over the page where the menu is not a plain sidebar — on a
// narrow screen, and on a wide one while the AI panel stands
// and the sidebar has left the layout. The content is the
// sidebar's own (see Shell): an article's table of contents,
// or a home page's list of articles, handed down as data by
// the layout that frames the page.
//
// The panel is Base UI's Drawer, in its non-modal form: the
// page behind it stays the reader's — it scrolls, and a press
// on it puts the drawer away — while the library carries the
// layer's own dealings: the outside press and the Escape that
// close it, the swipe that drags it away, and the focus.
// Focus leaving is not a dismissal: the page behind the
// drawer stays the reader's to work with — the AI above all,
// which focuses its own input as it opens.

export default function TocDrawer({ data }: { data: SidebarMenuData | null }) {
  const { drawerOpen, setDrawerOpen } = useFrame();
  // The drawer stands at the sidebar's side, and the sidebar is on the
  // right in a right-to-left language: it slides in from there, and a
  // swipe toward that edge puts it away.
  const rtl = useDocumentDirection() === "rtl";
  if (!data) {
    return null;
  }
  return (
    <Drawer.Root
      open={drawerOpen}
      onOpenChange={(next, details) => {
        if (!next && details.reason === "focus-out") {
          details.cancel();
          return;
        }
        setDrawerOpen(next);
      }}
      modal={false}
      swipeDirection={rtl ? "right" : "left"}
    >
      <Drawer.Portal>
        <Drawer.Viewport className="pointer-events-none fixed inset-0 z-40">
          <Drawer.Popup
            data-drawer-popup
            className="pointer-events-auto absolute inset-y-0 start-0 flex w-[85vw] max-w-80 flex-col bg-white shadow-2xl transition-transform duration-300 [&[data-ending-style]]:-translate-x-full [&[data-starting-style]]:-translate-x-full rtl:[&[data-ending-style]]:translate-x-full rtl:[&[data-starting-style]]:translate-x-full"
            onClick={(event) => {
              // A tap on a link inside the panel closes it
              // and follows the link, as a reader expects.
              if ((event.target as Element).closest("a")) {
                setDrawerOpen(false);
              }
            }}
          >
            <Drawer.Title className="sr-only">{data.label}</Drawer.Title>
            <div className="flex justify-end px-2 pt-2">
              <Drawer.Close
                className="cursor-pointer p-1.5 leading-none"
                aria-label={data.closeLabel}
              >
                <X className="block size-5" strokeWidth={1.75} aria-hidden />
              </Drawer.Close>
            </div>
            <Drawer.Content className="overflow-y-auto px-4 pt-1 pb-4">
              <SidebarMenu data={data} />
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
