import { site } from "../site-config";
import type { HomePageData } from "../page-data/home-page-data";
import AiLauncher from "./ai/AiLauncher";
import TocToggle from "./toc/TocToggle";
import Typeset from "./Typeset";

// One language's home page body, inside its layout's shell.

export default function HomeView({ language, data }: { language: string; data: HomePageData }) {
  return (
    <article>
      <header className="relative">
        <h1 className="pe-11 text-4xl font-extrabold">
          <TocToggle label={data.ui.contents} />
          {site.name}
        </h1>
        <AiLauncher className="top-0" />
      </header>

      <Typeset hasMath={data.hasMath} articleKey={`${language}/Home`}>
        <div className="prose mx-auto mt-8 w-full">{data.body}</div>
      </Typeset>
    </article>
  );
}
