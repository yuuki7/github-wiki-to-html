"use client";

import { Panda } from "lucide-react";
import { useFrame } from "../frame/Frame";

// The AI's launcher: the panda in the article header — at the
// date row's right end on an article page, and at the title's
// right end on the home page. It toggles the box through the
// frame's state, and its pressed state is that state. Where
// it stands in its containing block is the caller's word,
// passed as a class: the header's top corner, or the date
// row's middle.

export default function AiLauncher({ className }: { className: string }) {
  const { placement, toggleAi } = useFrame();
  return (
    <button
      type="button"
      className={
        "absolute end-0 cursor-pointer p-1.5 leading-none aria-pressed:[&_svg]:fill-current " +
        className
      }
      aria-label="AI"
      aria-pressed={placement !== "minimized"}
      onClick={toggleAi}
    >
      <Panda className="block size-6" strokeWidth={1.75} aria-hidden />
    </button>
  );
}
