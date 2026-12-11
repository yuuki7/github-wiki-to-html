export interface ArticleMetaProps {
  author: string;
  creationDate: string;
  modifiedDate?: string;
  language?: string;
  // Translation provenance for the byline; language falls back to the
  // default when omitted.
  translation?: {
    originalLanguage: string;
    originalHref: string;
  };
}
