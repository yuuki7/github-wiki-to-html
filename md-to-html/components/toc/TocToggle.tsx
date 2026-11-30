"use client";

import { TableOfContents, X } from "lucide-react";
import { useFrame } from "../frame/Frame";

// The menu's control at the head of the article's title. The
// menu itself, as a panel over the page, is the frame's
// drawer (see TocDrawer); this button toggles it through the
// frame's state, and the stylesheet shows it only where the
// menu has no place in the layout — on a narrow screen, and
// on a wide one while the AI panel stands.

export default function TocToggle({ label }: { label: string }) {
  const { drawerOpen, setDrawerOpen } = useFrame();
  return (
    <button
      type="button"
      className="toc-toggle"
      aria-label={label}
      aria-expanded={drawerOpen}
      onClick={() => setDrawerOpen(!drawerOpen)}
    >
      {drawerOpen ? (
        <X className="toc-toggle__icon" strokeWidth={1.75} aria-hidden />
      ) : (
        <TableOfContents
          className="toc-toggle__icon toc-toggle__icon--menu"
          strokeWidth={1.75}
          aria-hidden
        />
      )}
    </button>
  );
}
