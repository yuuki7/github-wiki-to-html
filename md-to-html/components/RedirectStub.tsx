import { uiFor } from "../lib/i18n/i18n";
import { absoluteUrl } from "../lib/routing/urls";
import { licenseHref } from "../lib/pages/metadata-shared";
import type { RedirectProps } from "../lib/types";
import SiteLink from "./SiteLink";

// A redirect stub: a minimal page that sends the reader to
// its target at once. It loads no scripts; its head points
// the canonical URL at the target, and a meta refresh follows
// the link it shows. The head elements are rendered here, as
// React lifts them into the document's head.

export default function RedirectStub({
  title,
  language = "en",
  targetHref,
}: RedirectProps) {
  const ui = uiFor(language);
  return (
    <>
      <title>{title}</title>
      <link rel="canonical" href={absoluteUrl(targetHref)} />
      <link rel="icon" type="image/jpeg" href="/assets/images/icon.jpg" />
      <link rel="license" href={licenseHref} />
      <link rel="stylesheet" href="/assets/css/page.css" />
      <meta name="robots" content="noindex" />
      <meta httpEquiv="refresh" content={`0; url=${targetHref}`} />

      <p>
        <SiteLink href={targetHref}>{ui.redirect}</SiteLink>
      </p>
    </>
  );
}
