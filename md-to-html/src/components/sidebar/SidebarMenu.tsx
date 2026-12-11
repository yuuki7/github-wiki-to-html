import type { SidebarMenuData } from "../../view/sidebar-menu.ts";
import SiteLink from "../../view/SiteLink";

const depthClass = (depth: number): string => {
  if (depth >= 4) {
    return "ms-12";
  }
  if (depth === 3) {
    return "ms-6";
  }
  return "";
};

// The same menu data serves as the wide sidebar and the drawer's contents.
export default function SidebarMenu({ data }: { data: SidebarMenuData }) {
  if (data.kind === "toc") {
    return (
      <nav>
        <ul>
          {data.items.map((item) => (
            <li
              key={item.href}
              className={`py-1.5 ${depthClass(item.depth)}`}
              data-depth={item.depth}
            >
              <a href={item.href}>{item.text}</a>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <ul>
      {data.items.map((item) => (
        <li key={item.href} className="py-1.5">
          <SiteLink href={item.href}>{item.text}</SiteLink>
        </li>
      ))}
    </ul>
  );
}
