"use client";

import { useEffect, useState } from "react";

// The narrow screen is Tailwind's own boundary: below the
// md breakpoint (48rem) the layout stacks into one column,
// in the stylesheet's variants and in this query alike.
export const NARROW_SCREEN_QUERY = "(width < 48rem)";

// Subscribes to a CSS media query and keeps the current match
// state in sync across viewport changes.
export const useMediaQuery = (queryString: string): boolean => {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(queryString);
    const update = () => setMatches(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [queryString]);

  return matches;
};
