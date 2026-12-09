import { articlePageDataFull } from "../lib/pages/page-data";
import type { PageEntry } from "../lib/types";
import AiLauncher from "./ai/AiLauncher";
import ArticleMeta from "./ArticleMeta";
import RedirectStub from "./RedirectStub";
import TocToggle from "./toc/TocToggle";
import Typeset from "./Typeset";

// One article page, or one redirect stub. `lang` is the language
// the page is served for: the article's own language, or, for a
// redirect (which carries no language), its directory's language.
//
// An article renders only itself; the head and the shell —
// the table of contents in the left sidebar, the footer —
// are its layout's, assembled from the same data
// (lib/page-data.ts). A redirect renders its stub, which the
// layout leaves bare.

export default async function ArticleView({ entry, lang }: { entry: PageEntry; lang: string }) {
  if (entry.data.kind !== "article" && entry.data.kind !== "redirect") {
    throw new Error(`${entry.id}: not an article or a redirect`);
  }

  const data = await articlePageDataFull(entry, lang);

  if (data.isRedirect) {
    return <RedirectStub title={entry.data.title} language={lang} targetHref={data.targetHref} />;
  }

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
        {/* oxlint-disable-next-line react/jsx-props-no-spreading */}
        <ArticleMeta {...data.meta}>
          <AiLauncher className="top-1/2 -translate-y-1/2" />
        </ArticleMeta>
      </header>

      <Typeset hasMath={data.hasMath} articleKey={`${lang}/${entry.id}`}>
        <div className="prose mx-auto mt-8 w-full">{data.body}</div>
      </Typeset>
    </article>
  );
}
