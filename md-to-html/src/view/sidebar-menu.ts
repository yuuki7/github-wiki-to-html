// Sidebar menu as data, shared by the wide-screen list and the drawer.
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

export interface SidebarTocItem extends SidebarLinkItem {
  depth: number;
}
