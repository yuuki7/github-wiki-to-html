import type { ReactNode } from "react";
import { defaultLanguage } from "../../lib/site-config";
import { type UiStrings, aiStringsFor } from "../../lib/i18n/i18n";
import { type FooterData, articlePageDataFull, homePageData } from "../../lib/pages/page-data";
import { routeForSegments } from "../../lib/routing/routes";
import { articleJsonLd } from "../../lib/pages/article-metadata";
import { homeJsonLd } from "../../lib/pages/home-metadata";
import Shell from "./Shell";
import { tocItems } from "../../lib/pipeline/toc";
import SidebarMenu from "../sidebar/SidebarMenu";
import type { AlternateLink, SidebarMenuData } from "../../lib/types";

// Component definitions keep the declaration form in this
// file: react/function-component-definition requires it for
// components, and func-style's expression form cannot hold
// at the same time.
// oxlint-disable-next-line func-style
function JsonLdScript({ data }: { data: string | null }) {
  if (!data) {
    return null;
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: data }} />;
}

// oxlint-disable-next-line func-style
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
        // oxlint-disable-next-line react/jsx-props-no-spreading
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

// The not-found page's frame, shared by the two places a
// not-found page is rendered: the layout, when a navigation
// inside the app reaches a path the table does not serve,
// and the app root's own not-found page, which a static
// host serves for a path nothing else answers.
// oxlint-disable-next-line func-style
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

// The head and the shell for one route, rendered by the
// layouts: a layout knows its route's segments, so it asks
// the route table what the route serves and frames the page
// accordingly. The one page the shell does not frame is a
// redirect stub, which sends the reader elsewhere at once
// and is rendered bare. A path the table does not serve is
// the not-found page: it is framed like any other page, in
// the default language, with no sidebar menu and no language
// switcher — a path that serves nothing has no versions.
export default async function RouteShell({
  segments,
  children,
}: {
  segments: string[];
  children: ReactNode;
}) {
  const route = routeForSegments(segments);
  if (route?.type === "stub") {
    return children;
  }

  if (!route) {
    return <NotFoundShell>{children}</NotFoundShell>;
  }

  if (route.type === "home") {
    const data = await homePageData(route.lang);
    const { ui } = data;
    const sidebarMenu: SidebarMenuData | null =
      data.listedPages.length === 0
        ? null
        : {
            kind: "list",
            label: ui.contents,
            closeLabel: ui.close,
            items: data.listedPages.map((page) => ({
              href: page.href,
              text: page.title,
            })),
          };
    return (
      <FramedRoute
        language={route.lang}
        languageLinks={data.languageLinks}
        isHome
        ui={ui}
        sidebarMenu={sidebarMenu}
        footer={data.footer}
        structuredData={homeJsonLd(data.canonical)}
      >
        {children}
      </FramedRoute>
    );
  }

  if (route.entry.data.kind !== "article") {
    return children;
  }
  const data = await articlePageDataFull(route.entry, route.lang);
  if (data.isRedirect) {
    return children;
  }
  const { ui } = data;
  const headings = tocItems(data.headings);
  const sidebarMenu: SidebarMenuData | null =
    headings.length === 0
      ? null
      : {
          kind: "toc",
          label: ui.contents,
          closeLabel: ui.close,
          items: headings,
        };
  return (
    <FramedRoute
      language={route.entry.data.language}
      languageLinks={data.articleLinks}
      ui={ui}
      sidebarMenu={sidebarMenu}
      footer={data.footer}
      structuredData={articleJsonLd({
        title: route.entry.data.title,
        language: route.entry.data.language,
        canonical: data.canonical,
        meta: data.meta,
      })}
    >
      {children}
    </FramedRoute>
  );
}
