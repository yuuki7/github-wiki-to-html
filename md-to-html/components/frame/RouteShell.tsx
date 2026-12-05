import type { ReactNode } from "react";
import site from "../../../data/site.json";
import { aiStringsFor } from "../../lib/i18n";
import { articlePageDataFull, homePageData } from "../../lib/page-data";
import { routeFor, routeTable } from "../../lib/routes";
import { jsonLd } from "../../lib/metadata";
import Shell from "./Shell";
import Toc, { tocItems } from "../toc/Toc";
import SiteLink from "../SiteLink";

// The head and the shell for one route, rendered by the
// layouts: a layout knows its route's segments, so it asks
// the route table what the route serves and frames the page
// accordingly. A page the shell does not frame — a redirect
// stub, which sends the reader elsewhere at once, and the
// not-found page — is rendered bare, exactly as it was when
// the pages framed themselves.

export default async function RouteShell({
  segments,
  children,
}: {
  segments: string[];
  children: ReactNode;
}) {
  // The segments are the route params as Next.js delivered
  // them, still percent-encoded; routeFor decodes them.
  const route = routeFor(routeTable(), segments);
  if (!route || route.type === "stub") return <>{children}</>;

  if (route.type === "home") {
    const data = await homePageData(route.lang);
    const ui = data.ui;
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html:
              jsonLd({
                title: site.name,
                language: route.lang,
                canonical: data.canonical,
                isHome: true,
              }) ?? "",
          }}
        />
        <Shell
          language={route.lang}
          languageLinks={data.languageLinks}
          isHome
          className="home"
          aiStrings={aiStringsFor(ui)}
          leftSidebarLabel={ui.contents}
          leftSidebarCloseLabel={ui.close}
          sidebarMenu={
            data.listedPages.length > 0
              ? {
                  kind: "list",
                  label: ui.contents,
                  closeLabel: ui.close,
                  items: data.listedPages.map((page) => ({
                    href: page.href,
                    text: page.title,
                  })),
                }
              : null
          }
          leftSidebar={
            data.listedPages.length > 0 ? (
              <ul>
                {data.listedPages.map((page) => (
                  <li key={page.id}>
                    <SiteLink href={page.href}>{page.title}</SiteLink>
                  </li>
                ))}
              </ul>
            ) : undefined
          }
          footer={data.footer}
        >
          {children}
        </Shell>
      </>
    );
  }

  // An article route for a redirect entry serves the entry's
  // stub, which the shell leaves bare, like a stub route.
  if (route.entry.data.kind !== "article") return <>{children}</>;
  const data = await articlePageDataFull(route.entry, route.lang);
  if (data.isRedirect) return <>{children}</>;
  const ui = data.ui;
  const headings = tocItems(data.headings);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html:
            jsonLd({
              title: route.entry.data.title,
              language: route.entry.data.language,
              canonical: data.canonical,
              meta: data.meta,
            }) ?? "",
        }}
      />
      <Shell
        language={route.entry.data.language}
        languageLinks={data.articleLinks}
        aiStrings={aiStringsFor(ui)}
        leftSidebarLabel={ui.contents}
        leftSidebarCloseLabel={ui.close}
        sidebarMenu={
          headings.length > 0
            ? {
                kind: "toc",
                label: ui.contents,
                closeLabel: ui.close,
                items: headings.map((heading) => ({
                  href: `#${heading.slug}`,
                  text: heading.text,
                  depth: heading.depth,
                })),
              }
            : null
        }
        leftSidebar={headings.length > 0 ? <Toc items={headings} /> : undefined}
        footer={data.footer}
      >
        {children}
      </Shell>
    </>
  );
}
