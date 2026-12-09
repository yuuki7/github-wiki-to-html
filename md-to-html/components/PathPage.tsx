import { notFound } from "next/navigation";
import { assertNever } from "../lib/assert";
import { routeView } from "../lib/pages/route-view";
import ArticleView from "./ArticleView";
import HomeView from "./HomeView";
import RedirectStub from "./RedirectStub";

// The one page component behind every route: it asks the
// route view (lib/pages/route-view.ts) what a path serves and
// renders that. The app directory is a single optional
// catch-all over this component, so the route table alone
// decides which paths exist and what language each is served
// in.
export default async function PathPage({ segments }: { segments: string[] }) {
  // The segments are the route params as Next.js delivered
  // them, still percent-encoded; the route table decodes them.
  const view = await routeView(segments);
  switch (view.kind) {
    case "home":
      return <HomeView language={view.language} data={view.data} />;
    case "article":
      return <ArticleView entry={view.entry} data={view.data} />;
    case "redirect":
      return (
        <RedirectStub
          title={view.entry.data.title}
          language={view.language}
          targetHref={view.targetHref}
        />
      );
    case "stub":
      return (
        <RedirectStub title={view.title} language={view.language} targetHref={view.targetHref} />
      );
    case "notFound":
      notFound();
    default:
      return assertNever(view);
  }
}
