import type { SidebarMenuData } from "../../lib/types";
import SiteLink from "../SiteLink";

// The same menu serves as the wide sidebar and the drawer's contents. Keeping
// its two renderings here makes their link and indentation rules identical.
export default function SidebarMenu({ data }: { data: SidebarMenuData }) {
  if (data.kind === "toc") {
    return (
      <nav className="toc">
        <ul>
          {data.items.map((item) => (
            <li
              key={item.href}
              className={`toc__item toc__item--depth-${item.depth}`}
            >
              <a className="toc__link" href={item.href}>
                {item.text}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <ul>
      {data.items.map((item) => (
        <li key={item.href}>
          <SiteLink href={item.href}>{item.text}</SiteLink>
        </li>
      ))}
    </ul>
  );
}
