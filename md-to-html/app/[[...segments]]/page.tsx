import PathPage, { allStaticParams } from "../../components/PathPage";

export function generateStaticParams() {
  return allStaticParams();
}

export default async function Page({
  params,
}: {
  params: Promise<{ segments?: string[] }>;
}) {
  const { segments = [] } = await params;
  return <PathPage segments={segments} />;
}
