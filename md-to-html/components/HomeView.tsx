import { site } from "../lib/site-config";
import { homePageData } from "../lib/pages/page-data";
import AiLauncher from "./ai/AiLauncher";
import TocToggle from "./toc/TocToggle";
import Typeset from "./Typeset";

// One language's home page: its article, inside the shell
// its layout renders. The head and the shell — the article
// list in the left sidebar, the footer — are the layout's,
// assembled from the same data (lib/page-data.ts).

export default async function HomeView({ lang }: { lang: string }) {
  const data = await homePageData(lang);
  return (
    <article className="article">
      <header className="article__header">
        <h1 className="article__title">
          <TocToggle label={data.ui.contents} />
          {site.name}
        </h1>
        <AiLauncher />
      </header>

      <Typeset hasMath={data.hasMath} articleKey={`${lang}/Home`}>
        <div className="article__main">{data.body}</div>
      </Typeset>
    </article>
  );
}
