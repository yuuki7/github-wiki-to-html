"use client";

import { Panda } from "lucide-react";
import { useFrame } from "../frame/FrameContext";

// The AI launcher: the panda in the article header (date row's right end on an
// article, title's right end on the home). Toggles the box through the frame's
// state, which is its pressed state; the caller places it by class.

export default function AiLauncher({ className }: { className: string }) {
  const { placement, toggleAi } = useFrame();
  return (
    <button
      type="button"
      className={`absolute end-0 cursor-pointer p-1.5 leading-none aria-pressed:[&_svg]:fill-current ${className}`}
      aria-label="AI"
      aria-pressed={placement !== "minimized"}
      onClick={toggleAi}
    >
      <Panda className="block size-6" strokeWidth={1.75} aria-hidden />
    </button>
  );
}
