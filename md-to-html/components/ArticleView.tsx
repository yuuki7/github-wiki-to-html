import type { ArticlePageData } from "../lib/pages/route-view";
import type { ArticleEntry } from "../lib/pipeline/content.ts";
import AiLauncher from "./ai/AiLauncher";
import ArticleMeta from "./ArticleMeta";
import TocToggle from "./toc/TocToggle";
import Typeset from "./Typeset";

// One article page. An old name (a redirect) and a redirect stub
// are not articles and are rendered by the page component itself
// (see PathPage); this view only ever gets a real article.
//
// An article renders only itself; the head and the shell —
// the table of contents in the left sidebar, the footer —
// are its layout's, assembled from the same route view
// (lib/pages/route-view.ts).

export default function ArticleView({
  entry,
  data,
}: {
  entry: ArticleEntry;
  data: ArticlePageData;
}) {
  return (
    <article>
      <header className="relative">
        <h1 className="text-4xl font-extrabold">
          <TocToggle label={data.ui.contents} />
          {entry.data.title}
        </h1>
        {/* The meta bundle is typed as the props type itself;
            enumerating its optional fields would pass explicit
            undefined values, which exactOptionalPropertyTypes
            rejects. */}
        <ArticleMeta {...data.meta}>
          <AiLauncher className="top-1/2 -translate-y-1/2" />
        </ArticleMeta>
      </header>

      {/* The entry id is already unique per page and language
          directory: it changes exactly when the article does. */}
      <Typeset hasMath={data.hasMath} articleKey={entry.id}>
        <div className="prose mx-auto mt-8 w-full">{data.body}</div>
      </Typeset>
    </article>
  );
}
