"use client";

import { Panda } from "lucide-react";
import { useFrame } from "../frame/Frame";

// The AI's launcher: the panda in the article header — at the
// date row's right end on an article page, and at the title's
// right end on the home page. It toggles the box through the
// frame's state, and its pressed state is that state.

export default function AiLauncher() {
  const { placement, toggleAi } = useFrame();
  return (
    <button
      type="button"
      className="ai-launcher"
      aria-label="AI"
      aria-pressed={placement !== "minimized"}
      onClick={toggleAi}
    >
      <Panda strokeWidth={1.75} aria-hidden />
    </button>
  );
}
