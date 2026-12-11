import type { SidebarMenuData } from "../../lib/view/sidebar-menu.ts";
import SiteLink from "../../lib/view/SiteLink";

// The same menu serves as the wide sidebar and the drawer's contents. Keeping
// its two renderings here makes their link and indentation rules identical.

// A contents item steps in by its depth: each level stands
// one step further in than the one above it.
const depthClass = (depth: number): string => {
  if (depth >= 4) {
    return "ms-12";
  }
  if (depth === 3) {
    return "ms-6";
  }
  return "";
};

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
