import "./globals.css";
import LanguageDocument from "../components/language/LanguageDocument";
import NotFoundView from "../components/NotFoundView";
import { NotFoundShell } from "../components/frame/RouteShell";
import { defaultLanguage } from "../lib/site-config";

// The site's not-found page, at the app root: a static host
// serves this file (as 404.html) for every path the site
// does not serve, so it renders the whole document itself —
// the language document and the shell's not-found frame —
// in the default language.
export default function NotFound() {
  return (
    <LanguageDocument language={defaultLanguage}>
      <NotFoundShell>
        <NotFoundView />
      </NotFoundShell>
    </LanguageDocument>
  );
}
