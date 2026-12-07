import assert from "node:assert/strict";
import { test } from "vitest";
import {
  framePlacementReducer,
  resolveEffectivePlacement,
} from "../../lib/frame/frame-placement.ts";

test("toggle opens docked on wide screens and floating on narrow screens", () => {
  assert.equal(
    framePlacementReducer("minimized", { type: "toggle", narrowScreen: false }),
    "docked",
  );
  assert.equal(
    framePlacementReducer("minimized", { type: "toggle", narrowScreen: true }),
    "floating",
  );
});

test("toggle minimizes from any open placement", () => {
  for (const state of ["docked", "floating", "fullscreen"] as const) {
    assert.equal(
      framePlacementReducer(state, { type: "toggle", narrowScreen: false }),
      "minimized",
    );
    assert.equal(
      framePlacementReducer(state, { type: "toggle", narrowScreen: true }),
      "minimized",
    );
  }
});

test("set transitions directly to the requested placement", () => {
  assert.equal(
    framePlacementReducer("docked", { type: "set", placement: "fullscreen" }),
    "fullscreen",
  );
});

test("resolveEffectivePlacement demotes docked to floating on narrow screens", () => {
  assert.equal(resolveEffectivePlacement("docked", true), "floating");
  assert.equal(resolveEffectivePlacement("docked", false), "docked");
  assert.equal(resolveEffectivePlacement("fullscreen", true), "fullscreen");
  assert.equal(resolveEffectivePlacement("minimized", true), "minimized");
});
