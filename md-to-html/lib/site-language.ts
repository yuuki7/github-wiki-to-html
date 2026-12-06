import site from "../../data/site.json" with { type: "json" };

// The one module that names data/site.json. The client-side
// language UI needs only i18next's fallback code, and the
// server-side configuration (lib/site-config.ts) needs the
// raw value to validate — both take it from here, so the
// file is named in exactly one place and the Zod validator
// is not shipped to browsers.
export const rawSite: {
  name: string;
  url: string;
  wiki_url: string;
  language: string;
  languages: string[];
} = site;

export const defaultLanguage: string = site.language;
