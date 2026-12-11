import assert from "node:assert/strict";
import { test } from "vitest";
import { shouldFocusComposer } from "../../../src/frame/composer-focus.ts";

test("opening the assistant focuses its composer", () => {
  // From minimized to every open form, on any screen kind.
  for (const next of ["docked", "floating", "fullscreen"] as const) {
    assert.equal(shouldFocusComposer("minimized", next, false), true, next);
  }
});

test("moving between open forms does not steal the focus", () => {
  const open = ["docked", "floating", "fullscreen"] as const;
  for (const previous of open) {
    for (const next of open) {
      assert.equal(shouldFocusComposer(previous, next, false), false, `${previous} to ${next}`);
    }
  }
});

test("closing and staying closed focus nothing", () => {
  assert.equal(shouldFocusComposer("docked", "minimized", false), false);
  assert.equal(shouldFocusComposer("minimized", "minimized", false), false);
});

test("a touch screen never gets the focus, and its keyboard", () => {
  assert.equal(shouldFocusComposer("minimized", "floating", true), false);
  assert.equal(shouldFocusComposer("minimized", "docked", true), false);
});
