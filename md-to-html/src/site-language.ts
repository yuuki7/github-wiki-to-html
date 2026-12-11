import site from "../../data/site.json" with { type: "json" };

// The one src module importing data/site.json: client code gets the
// fallback language without pulling in the Zod validator.
export const rawSite: {
  name: string;
  url: string;
  wiki_url: string;
  language: string;
  languages: string[];
} = site;

export const defaultLanguage: string = site.language;
