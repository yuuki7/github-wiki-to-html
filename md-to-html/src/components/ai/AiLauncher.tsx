"use client";

import { Panda } from "lucide-react";
import { useFrame } from "../frame/FrameContext";

// The AI launcher panda, at the right end of an article's date row or a
// home/not-found title; the caller sets its vertical offset. Pressed
// whenever the assistant is not minimized.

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
