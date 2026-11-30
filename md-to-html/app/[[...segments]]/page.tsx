import PathPage from "../../components/PathPage";
import { servedPaths } from "../../lib/routes";

export function generateStaticParams() {
  return servedPaths().map((segments) => ({ segments }));
}

export default async function Page({
  params,
}: {
  params: Promise<{ segments?: string[] }>;
}) {
  const { segments = [] } = await params;
  return <PathPage segments={segments} />;
}
