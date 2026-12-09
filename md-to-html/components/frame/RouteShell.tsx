import type { ReactNode } from "react";
import { defaultLanguage } from "../../lib/site-config";
import { type UiStrings, aiStringsFor } from "../../lib/i18n/ui";
import { type FooterData } from "../../lib/pages/page-data-shared";
import { homePageData } from "../../lib/pages/home-page-data";
import { articleJsonLd } from "../../lib/pages/article-metadata";
import { homeJsonLd } from "../../lib/pages/home-metadata";
import { assertNever } from "../../lib/assert";
import type { HomePageData } from "../../lib/pages/home-page-data";
import { type ArticlePageData, type RouteView } from "../../lib/pages/route-view";
import { tocItems } from "../../lib/pipeline/toc";
import SidebarMenu from "../sidebar/SidebarMenu";
import type { AlternateLink, SidebarMenuData } from "../../lib/types";
import Shell from "./Shell";

function JsonLdScript({ data }: { data: string | null }) {
  if (!data) {
    return null;
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: data }} />;
}

function FramedRoute({
  language,
  languageLinks,
  isHome,
  ui,
  sidebarMenu,
  footer,
  structuredData,
  children,
}: {
  language: string;
  languageLinks: AlternateLink[];
  isHome?: boolean;
  ui: UiStrings;
  sidebarMenu: SidebarMenuData | null;
  footer: FooterData;
  structuredData: string | null;
  children: ReactNode;
}) {
  return (
    <>
      <JsonLdScript data={structuredData} />
      <Shell
        language={language}
        languageLinks={languageLinks}
        // The conditional spread is how an optional prop is
        // omitted under exactOptionalPropertyTypes: passing
        // isHome={undefined} explicitly would not type-check.
        {...(isHome ? { isHome: true } : {})}
        aiStrings={aiStringsFor(ui)}
        leftSidebarLabel={ui.contents}
        leftSidebarCloseLabel={ui.close}
        sidebarMenu={sidebarMenu}
        leftSidebar={sidebarMenu ? <SidebarMenu data={sidebarMenu} /> : undefined}
        footer={footer}
      >
        {children}
      </Shell>
    </>
  );
}

// The home page's left-sidebar menu: its listed articles, or
// nothing when it has none.
const homeMenu = (data: HomePageData): SidebarMenuData | null =>
  data.listedPages.length === 0
    ? null
    : {
        kind: "list",
        label: data.ui.contents,
        closeLabel: data.ui.close,
        items: data.listedPages.map((page) => ({
          href: page.href,
          text: page.title,
        })),
      };

// The article's left-sidebar menu: its table of contents, or
// nothing when it has no headings to list.
const articleMenu = (data: ArticlePageData): SidebarMenuData | null => {
  const headings = tocItems(data.headings);
  return headings.length === 0
    ? null
    : {
        kind: "toc",
        label: data.ui.contents,
        closeLabel: data.ui.close,
        items: headings,
      };
};

// The not-found page's frame, shared by the two places a
// not-found page is rendered: the layout, when a navigation
// inside the app reaches a path the table does not serve,
// and the app root's own not-found page, which a static
// host serves for a path nothing else answers.
export async function NotFoundShell({ children }: { children: ReactNode }) {
  const data = await homePageData(defaultLanguage);
  return (
    <FramedRoute
      language={defaultLanguage}
      languageLinks={[]}
      ui={data.ui}
      sidebarMenu={null}
      footer={data.footer}
      structuredData={null}
    >
      {children}
    </FramedRoute>
  );
}

// The shell for one route, rendered by the layout around the page.
// The route view (lib/pages/route-view.ts) has already decided what
// the path serves, so this only chooses the frame for it: redirect
// stubs send the reader elsewhere at once and are left bare, and a
// path the table does not serve is the not-found page, framed like
// any other page in the default language, with no sidebar menu and
// no language switcher.
export default async function RouteShell({
  view,
  children,
}: {
  view: RouteView;
  children: ReactNode;
}) {
  switch (view.kind) {
    case "stub":
    case "redirect":
      return children;
    case "notFound":
      return <NotFoundShell>{children}</NotFoundShell>;
    case "home":
      return (
        <FramedRoute
          language={view.language}
          languageLinks={view.data.languageLinks}
          isHome
          ui={view.data.ui}
          sidebarMenu={homeMenu(view.data)}
          footer={view.data.footer}
          structuredData={homeJsonLd(view.data.canonical)}
        >
          {children}
        </FramedRoute>
      );
    case "article":
      return (
        <FramedRoute
          language={view.language}
          languageLinks={view.data.articleLinks}
          ui={view.data.ui}
          sidebarMenu={articleMenu(view.data)}
          footer={view.data.footer}
          structuredData={articleJsonLd({
            title: view.entry.data.title,
            language: view.entry.data.language,
            canonical: view.data.canonical,
            meta: view.data.meta,
          })}
        >
          {children}
        </FramedRoute>
      );
    default:
      return assertNever(view);
  }
}
