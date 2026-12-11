import assert from "node:assert/strict";
import { test } from "vitest";
import {
  MIN_AI_PANEL_WIDTH,
  computeTargetAiPanelWidth,
  doesSidebarFit,
  parseSavedWidth,
} from "../../../src/frame/frame-layout.ts";

test("parseSavedWidth reads the stored string as the number it names", () => {
  assert.equal(parseSavedWidth(null), null);
  assert.equal(parseSavedWidth("320"), 320);
  assert.equal(parseSavedWidth(" 12.5 "), 12.5);
  assert.equal(parseSavedWidth(""), 0);
  // A string that names no number is NaN, which
  // computeTargetAiPanelWidth rejects like a missing width.
  assert.ok(Number.isNaN(parseSavedWidth("wide")));
  assert.equal(parseSavedWidth("Infinity"), Number.POSITIVE_INFINITY);
});

test("computeTargetAiPanelWidth uses saved width when positive and finite", () => {
  assert.equal(computeTargetAiPanelWidth(450, 1440, 600), 450);
});

test("computeTargetAiPanelWidth falls back to viewport minus article column, clamped to min width", () => {
  assert.equal(computeTargetAiPanelWidth(null, 1440, 600), 840);
  assert.equal(computeTargetAiPanelWidth(0, 1440, 600), 840);
  assert.equal(computeTargetAiPanelWidth(Number.NaN, 1440, 600), 840);
  assert.equal(computeTargetAiPanelWidth(null, 800, 600), MIN_AI_PANEL_WIDTH);
});

test("doesSidebarFit checks positive AI width and combined column fit", () => {
  assert.equal(doesSidebarFit(0, 1600, 900), false);
  assert.equal(doesSidebarFit(400, 1600, 900), true);
  assert.equal(doesSidebarFit(700, 1600, 900), true);
  assert.equal(doesSidebarFit(701, 1600, 900), false);
});
