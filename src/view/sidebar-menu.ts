// The left sidebar's menu as data, for the frame's drawer (see TocDrawer): what
// the sidebar shows as a plain list on a wide screen -- an article's contents or
// a home page's articles -- as items, wherever the drawer opens. A contents item
// carries its heading depth; a list item has none.
export type SidebarMenuData =
  | {
      kind: "toc";
      label: string;
      closeLabel: string;
      items: SidebarTocItem[];
    }
  | {
      kind: "list";
      label: string;
      closeLabel: string;
      items: SidebarLinkItem[];
    };

interface SidebarLinkItem {
  href: string;
  text: string;
}

// A contents item: a link plus the depth its heading stood at.
export interface SidebarTocItem extends SidebarLinkItem {
  depth: number;
}
