import type { ReactNode } from "react";
import { routeMetadata } from "../../../components/language/LanguageRoutePage";
import LanguageRouteLayout from "../../../components/language/LanguageRouteLayout";

export default function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ path?: string[] }>;
}) {
  return (
    <LanguageRouteLayout language="zh-hant" prefixed params={params}>
      {children}
    </LanguageRouteLayout>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  return routeMetadata("zh-hant", true, params);
}
