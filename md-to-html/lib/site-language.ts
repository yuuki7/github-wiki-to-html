import site from "../../data/site.json" with { type: "json" };

// The client-side language UI needs only i18next's fallback code. Keep this
// tiny dependency separate from the server-side Zod validation in
// site-config.ts, so the schema validator is not shipped to browsers.
export const defaultLanguage: string = site.language;
