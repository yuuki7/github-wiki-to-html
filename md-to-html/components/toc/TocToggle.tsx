"use client";

import { TableOfContents, X } from "lucide-react";
import { useFrame } from "../frame/Frame";

// The menu's control at the head of the article's title. The
// menu itself, as a panel over the page, is the frame's
// drawer (see TocDrawer); this button toggles it through the
// frame's state, and it stands only where the menu has no
// place in the layout — on a narrow screen, and on a wide
// one while the AI panel stands (see Frame). Its icon
// follows the menu's state: the table of contents while the
// menu is closed, a cross while it stands. The table of
// contents is mirrored left-to-right, its dots at the start
// of each line.

export default function TocToggle({ label }: { label: string }) {
  const { drawerOpen, setDrawerOpen, tocToggleShown } = useFrame();
  return (
    <button
      type="button"
      className={
        "me-1 cursor-pointer items-center p-0.5 align-middle " +
        (tocToggleShown ? "inline-flex" : "hidden")
      }
      aria-label={label}
      aria-expanded={drawerOpen}
      onClick={() => setDrawerOpen(!drawerOpen)}
    >
      {drawerOpen ? (
        <X className="block size-[0.6em]" strokeWidth={1.75} aria-hidden />
      ) : (
        <TableOfContents
          className="block size-[0.6em] -scale-x-100"
          strokeWidth={1.75}
          aria-hidden
        />
      )}
    </button>
  );
}
