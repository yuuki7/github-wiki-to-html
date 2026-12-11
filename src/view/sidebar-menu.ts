// The left sidebar's menu as data, for the frame's drawer (see
// TocDrawer): the same content the sidebar itself shows as a
// plain list on a wide screen — an article's table of contents,
// or a home page's list of articles — carried as items so the
// drawer can render it wherever the menu opens as a panel over
// the page. A table of contents item carries its heading's
// depth; a list item has none.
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
