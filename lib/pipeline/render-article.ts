import type { Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import type { ComponentType, ReactNode } from "react";

// A processed article tree becomes JSX: the one place the
// tree meets React. The caller names the component anchors
// become — the app passes its router link (see lib/view/SiteLink) —
// so this module stays free of the framework, and the
// pipeline's output shape can be pinned by the unit tests.

export interface AnchorProps {
  href?: string;
  children?: ReactNode;
  [key: string]: unknown;
}

export const renderTree = (tree: Root, Anchor: ComponentType<AnchorProps>): ReactNode =>
  toJsxRuntime(tree, {
    Fragment,
    jsx,
    jsxs,
    components: { a: Anchor },
  });
