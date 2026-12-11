import { uiFor } from "../i18n/ui";
// The stub's body: the language its link is written in, and the
// target URL already resolved to the version's own URL form. The rest
// of the stub's page is its metadata (src/page-data/route-metadata.ts).
interface RedirectProps {
  // The version the stub stands in for. The default only covers a
  // caller that does not know the language.
  language?: string;
  targetHref: string;
}
import SiteLink from "../view/SiteLink";

// A redirect stub: a minimal page that sends the reader on at once. Its head
// is the route view's metadata; the body is the meta refresh React hoists and
// the link for a browser that does not follow it.

export default function RedirectStub({ language = "en", targetHref }: RedirectProps) {
  const ui = uiFor(language);
  return (
    <>
      <meta httpEquiv="refresh" content={`0; url=${targetHref}`} />
      <p>
        <SiteLink href={targetHref}>{ui.redirect}</SiteLink>
      </p>
    </>
  );
}
