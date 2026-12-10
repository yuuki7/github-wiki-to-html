import { uiFor } from "../lib/i18n/ui";
import type { RedirectProps } from "../lib/types";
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
