import type { ArticlePageData } from "../page-data/route-view";
import type { ArticleEntry } from "../pipeline/content.ts";
import AiLauncher from "./ai/AiLauncher";
import ArticleMeta from "./ArticleMeta";
import TocToggle from "./toc/TocToggle";
import Typeset from "./Typeset";

// One article page. Old names (redirects) and stubs are the page component's
// (see PathPage); this view only gets a real article. It renders only itself:
// head and shell are its layout's, from the same route view.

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
        {/* The meta bundle is typed as ArticleMetaProps itself; enumerating
            its optional fields would pass explicit undefined values, which
            exactOptionalPropertyTypes rejects. */}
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
