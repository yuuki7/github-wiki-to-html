import { uiFor } from "../lib/i18n/ui";
// The stub's body: the language its link is written in, and the
// target URL already resolved to the version's own URL form. The rest
// of the stub's page is its metadata (lib/pages/route-metadata.ts).
interface RedirectProps {
  // The version the stub stands in for. The default only covers a
  // caller that does not know the language.
  language?: string;
  targetHref: string;
}
import SiteLink from "../lib/view/SiteLink";

// A redirect stub: a minimal page that sends the reader to its
// target at once. Its head — the title, the canonical URL at the
// target, no indexing, the icon and the color scheme — is the
// route view's metadata (lib/pages/route-metadata.ts), like every
// page's. What is left here is the stub's own body: the meta
// refresh that moves the reader, hoisted into the head by React,
// and the link for a reader whose browser does not follow it.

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
