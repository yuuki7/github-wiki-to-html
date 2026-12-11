import type { ReactNode } from "react";
import { site } from "../../site-config";
import { homeHref } from "../../routing/urls";
import type { FooterData } from "../../page-data/page-data-shared";
import type { AiStrings } from "../../i18n/ui.ts";
import type { AlternateLink } from "../../routing/urls.ts";
import type { SidebarMenuData } from "../../view/sidebar-menu.ts";
import LanguageMenu from "../language/LanguageMenu";
import SiteLink from "../../view/SiteLink";
import ExpressiveCodeScripts from "../ExpressiveCodeScripts";
import Frame from "./Frame";

// The app's shell around the article: scripts, the header with the language
// switcher, the sidebars, the footer. The layouts render it, and framework
// navigation keeps it standing, so a half-typed AI question survives a move.

interface Props {
  language: string;
  languageLinks?: AlternateLink[];
  isHome?: boolean;
  aiStrings: AiStrings;
  sidebarMenu?: SidebarMenuData | null;
  footer: FooterData;
  children: ReactNode;
}

export default function Shell({
  language,
  languageLinks,
  isHome,
  aiStrings,
  sidebarMenu,
  footer,
  children,
}: Props) {
  return (
    <>
      <Frame
        aiStrings={aiStrings}
        sidebarMenu={sidebarMenu ?? null}
        header={
          <header className="mx-auto w-full max-w-prose">
            <nav
              className={[
                "flex flex-wrap items-baseline gap-x-6 gap-y-1",
                isHome ? "justify-start" : "justify-between",
              ].join(" ")}
            >
              {!isHome && <SiteLink href={homeHref(language)}>{site.name}</SiteLink>}
              {languageLinks && languageLinks.length > 1 && (
                <LanguageMenu
                  language={language}
                  languageLinks={languageLinks}
                  isHome={isHome ?? false}
                />
              )}
            </nav>
          </header>
        }
        footer={
          <footer className="mx-auto w-full max-w-prose">
            {footer.body}
            <SiteLink href={footer.editHref}>{footer.editLabel}</SiteLink>
          </footer>
        }
      >
        {children}
      </Frame>

      <ExpressiveCodeScripts />
    </>
  );
}
