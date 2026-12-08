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
    <article>
      <header className="relative">
        <h1 className="pe-11 text-4xl font-extrabold">
          <TocToggle label={data.ui.contents} />
          {site.name}
        </h1>
        <AiLauncher className="top-0" />
      </header>

      <Typeset hasMath={data.hasMath} articleKey={`${lang}/Home`}>
        <div className="prose mx-auto mt-8 w-full">{data.body}</div>
      </Typeset>
    </article>
  );
}
