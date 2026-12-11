"use client";

import { useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { ChevronDown } from "lucide-react";
import { languageName } from "../../i18n/language";
import type { AlternateLink } from "../../routing/urls.ts";
import SiteLink from "../../view/SiteLink";

// The header's language switcher: a button naming the current language opens a
// panel of every language -- one control, however many languages the site
// gains. The panel is Base UI's Popover.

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
          {/* Absolute positioning: the panel sits in the page and travels
              with the button as it scrolls. It opens from the button's
              start edge on a home page, its end edge elsewhere. */}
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
