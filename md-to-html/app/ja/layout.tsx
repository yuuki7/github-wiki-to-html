import type { ReactNode } from "react";
import LanguageDocument from "../../components/language/LanguageDocument";

export default function Layout({ children }: { children: ReactNode }) {
  return <LanguageDocument language="ja">{children}</LanguageDocument>;
}
