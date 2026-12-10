"use client";

import { useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { ChevronDown } from "lucide-react";
import { languageName } from "../../lib/i18n/language";
import type { AlternateLink } from "../../lib/routing/urls.ts";
import SiteLink from "../../lib/view/SiteLink";

// The header's language switcher: a button naming the current
// language, opening a panel with every language. However many
// languages the site gains, the header keeps this one control.
//
// The panel is Base UI's Popover. Its positioner uses the
// library's absolute position method, so the panel sits in the
// page and travels with the button as the page scrolls. The
// layout hands the menu each page's languages as props, and
// navigation re-renders it like everything else in the frame.
// On a home page the panel opens from the button's start
// edge, elsewhere from its end edge.

export default function LanguageMenu({
  language,
  languageLinks,
  isHome,
}: {
  language: string;
  languageLinks: AlternateLink[];
  isHome: boolean;
}) {
  const [open, setOpen] = useState(false);
  if (languageLinks.length <= 1) {
    return null;
  }
  return (
    <div>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger className="inline-flex cursor-pointer items-center gap-1.5">
          <span aria-hidden="true">🌐</span> {languageName(language)}
          <ChevronDown className="size-4" aria-hidden />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner
            className="z-60"
            side="bottom"
            align={isHome ? "start" : "end"}
            sideOffset={4}
            positionMethod="absolute"
          >
            <Popover.Popup
              data-language-panel
              className="flex max-h-[60vh] min-w-40 flex-col gap-1 overflow-y-auto border border-gray-300 bg-white p-2 shadow-lg"
              render={<ul />}
            >
              {languageLinks.map((link) => (
                <li key={link.language}>
                  {link.language === language ? (
                    <span aria-current="true">{languageName(link.language)}</span>
                  ) : (
                    // The panel survives the navigation (the frame
                    // does), so the choice closes it by hand.
                    <SiteLink
                      className="block"
                      href={link.href}
                      hrefLang={link.language}
                      lang={link.language}
                      onClick={() => setOpen(false)}
                    >
                      {languageName(link.language)}
                    </SiteLink>
                  )}
                </li>
              ))}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
