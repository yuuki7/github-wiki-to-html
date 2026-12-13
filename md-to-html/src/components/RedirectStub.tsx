import { getUiStrings } from "../i18n/ui";
// The stub's body inputs: the language its link is written in, and the
// target href for that language. The head is getViewMetadata's.
interface RedirectProps {
  language?: string;
  targetHref: string;
}
import SiteLink from "../view/SiteLink";

// A redirect stub: a minimal page that sends the reader on at once. The body
// is the meta refresh React hoists and the link for a browser that does not
// follow it.

export default function RedirectStub({ language = "en", targetHref }: RedirectProps) {
  const ui = getUiStrings(language);
  return (
    <>
      <meta httpEquiv="refresh" content={`0; url=${targetHref}`} />
      <p>
        <SiteLink href={targetHref}>{ui.redirect}</SiteLink>
      </p>
    </>
  );
}
