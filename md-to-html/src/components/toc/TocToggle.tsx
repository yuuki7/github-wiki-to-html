"use client";

import { TableOfContents, X } from "lucide-react";
import { useFrame } from "../frame/FrameContext";

// The menu control at a page title's head, shown only where the menu has no
// place in the layout.

export default function TocToggle({ label }: { label: string }) {
  const { drawerOpen, setDrawerOpen, tocToggleShown } = useFrame();
  return (
    <button
      type="button"
      className={`me-1 cursor-pointer items-center p-0.5 align-middle ${
        tocToggleShown ? "inline-flex" : "hidden"
      }`}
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
