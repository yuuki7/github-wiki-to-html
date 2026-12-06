"use client";

import { useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { languageName } from "../../lib/i18n/i18n";
import type { AlternateLink } from "../../lib/types";
import SiteLink from "../SiteLink";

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
  if (languageLinks.length <= 1) return null;
  return (
    <div className="language-menu">
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger className="language-menu__button">
          <span aria-hidden="true">🌐</span> {languageName(language)}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner
            className="language-menu__positioner"
            side="bottom"
            align={isHome ? "start" : "end"}
            sideOffset={4}
            positionMethod="absolute"
          >
            <Popover.Popup className="language-menu__panel" render={<ul />}>
              {languageLinks.map((link) => (
                <li key={link.language}>
                  {link.language === language ? (
                    <span aria-current="true">
                      {languageName(link.language)}
                    </span>
                  ) : (
                    <SiteLink
                      href={link.href}
                      hrefLang={link.language}
                      lang={link.language}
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
