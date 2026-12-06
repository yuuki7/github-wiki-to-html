"use client";

import { useEffect, useState } from "react";

export const NARROW_SCREEN_QUERY = "(max-width: 60rem)";

// Subscribes to a CSS media query and keeps the current match
// state in sync across viewport changes.
export function useMediaQuery(queryString: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(queryString);
    const update = () => setMatches(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [queryString]);

  return matches;
}
