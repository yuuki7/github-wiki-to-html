import type { Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import type { ComponentType, ReactNode } from "react";

// Hast tree to JSX: the one place the tree meets React. The caller
// supplies the anchor component, so no router dependency enters here.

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
