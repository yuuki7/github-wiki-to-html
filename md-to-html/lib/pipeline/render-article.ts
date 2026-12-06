import type { Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import type { ReactNode } from "react";
import SiteLink from "../../components/SiteLink.ts";

// A processed article tree becomes JSX: the one place the
// tree meets React, where the anchor mapping lives — internal
// links go through the framework's router (see SiteLink).

export function renderTree(tree: Root): ReactNode {
  return toJsxRuntime(tree, {
    Fragment,
    jsx,
    jsxs,
    components: { a: SiteLink },
  });
}
