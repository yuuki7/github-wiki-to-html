import site from "../data/site.json" with { type: "json" };

// The one module that names data/site.json: the client language UI needs only
// i18next's fallback code, and the server configuration needs the raw value to
// validate, so the Zod validator never ships to browsers.
export const rawSite: {
  name: string;
  url: string;
  wiki_url: string;
  language: string;
  languages: string[];
} = site;

export const defaultLanguage: string = site.language;
