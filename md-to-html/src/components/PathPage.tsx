import { notFound } from "next/navigation";
import { assertNever } from "../assert";
import { routeView } from "../page-data/route-view";
import ArticleView from "./ArticleView";
import HomeView from "./HomeView";
import RedirectStub from "./RedirectStub";

// The one page component behind every route: it asks the route view what a
// path serves and renders that, so one catch-all route leaves path and
// language decisions to the route view.
export default async function PathPage({ segments }: { segments: string[] }) {
  // Segments arrive percent-encoded; findRoute decodes them once.
  const view = await routeView(segments);
  switch (view.kind) {
    case "home":
      return <HomeView language={view.language} data={view.data} />;
    case "article":
      return <ArticleView entry={view.entry} data={view.data} />;
    case "redirect":
      return <RedirectStub language={view.language} targetHref={view.targetHref} />;
    case "stub":
      return <RedirectStub language={view.language} targetHref={view.targetHref} />;
    case "notFound":
      notFound();
    default:
      return assertNever(view);
  }
}
