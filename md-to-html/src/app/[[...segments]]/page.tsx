import PathPage from "../../components/PathPage";
import { routeTable, servedPaths, siteConfig } from "../../routing/routes";

export const generateStaticParams = () =>
  servedPaths(routeTable(), siteConfig).map((segments) => ({
    segments,
  }));

export default async function Page({ params }: { params: Promise<{ segments?: string[] }> }) {
  const { segments = [] } = await params;
  return <PathPage segments={segments} />;
}
