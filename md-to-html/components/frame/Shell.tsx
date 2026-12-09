import type { ReactNode } from "react";
import { site } from "../../lib/site-config";
import { homeHref } from "../../lib/routing/urls";
import type { FooterData } from "../../lib/pages/page-data-shared";
import type { AiStrings, AlternateLink, SidebarMenuData } from "../../lib/types";
import LanguageMenu from "../language/LanguageMenu";
import SiteLink from "../SiteLink";
import ExpressiveCodeScripts from "../ExpressiveCodeScripts";
import Frame from "./Frame";

// The shell of the app: everything around the article — the
// scripts, the header with the language switcher, the two
// sidebars, and the footer. The layouts render it, not the
// pages, and the framework's navigation keeps the layout
// standing while the reader moves between pages, so what the
// reader has in the shell — a half-typed question to the AI
// above all — is not thrown away by moving.
//
// The left sidebar is an <aside> holding the page's menu as a
// plain list: on a wide screen the menu is a plain sidebar
// there. Where the menu is not in the layout — on a narrow
// screen, and on a wide one while the AI panel stands — the
// same menu opens as the frame's drawer over the page (see
// TocDrawer), worked by the article title's own button (see
// TocToggle). A page whose sidebar would be empty passes no
// content, and the aside stays empty.

interface Props {
  language: string;
  languageLinks?: AlternateLink[];
  isHome?: boolean;
  aiStrings: AiStrings;
  leftSidebar?: ReactNode;
  sidebarMenu?: SidebarMenuData | null;
  leftSidebarLabel: string;
  leftSidebarCloseLabel: string;
  footer: FooterData;
  children: ReactNode;
}

export default function Shell({
  language,
  languageLinks,
  isHome,
  aiStrings,
  leftSidebar,
  sidebarMenu,
  leftSidebarLabel,
  leftSidebarCloseLabel,
  footer,
  children,
}: Props) {
  return (
    <>
      <Frame
        aiStrings={aiStrings}
        sidebarMenu={sidebarMenu ?? null}
        leftSidebarLabel={leftSidebarLabel}
        leftSidebarCloseLabel={leftSidebarCloseLabel}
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
        leftSidebar={leftSidebar}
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
