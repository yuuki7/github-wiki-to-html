"use client";

import { Drawer } from "@base-ui/react/drawer";
import { X } from "lucide-react";
import type { SidebarMenuData } from "../../lib/types";
import { useFrame } from "../frame/Frame";
import SiteLink from "../SiteLink";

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
  if (!data || data.items.length === 0) return null;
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
      swipeDirection="left"
    >
      <Drawer.Portal>
        <Drawer.Viewport className="sidebar-drawer__viewport">
          <Drawer.Popup
            className="sidebar-drawer__popup"
            onClick={(event) => {
              // A tap on a link inside the panel closes it
              // and follows the link, as a reader expects.
              if ((event.target as Element).closest("a")) {
                setDrawerOpen(false);
              }
            }}
          >
            <Drawer.Title className="sidebar-drawer__title">
              {data.label}
            </Drawer.Title>
            <div className="sidebar-drawer__bar">
              <Drawer.Close
                className="sidebar-drawer__close"
                aria-label={data.closeLabel}
              >
                <X strokeWidth={1.75} aria-hidden />
              </Drawer.Close>
            </div>
            <Drawer.Content className="sidebar-drawer__content">
              {data.kind === "toc" ? (
                <nav className="toc">
                  <ul>
                    {data.items.map((item) => (
                      <li
                        key={item.href}
                        className={`toc__item toc__item--depth-${item.depth ?? 2}`}
                      >
                        <a className="toc__link" href={item.href}>
                          {item.text}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              ) : (
                <ul>
                  {data.items.map((item) => (
                    <li key={item.href}>
                      <SiteLink href={item.href}>{item.text}</SiteLink>
                    </li>
                  ))}
                </ul>
              )}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
