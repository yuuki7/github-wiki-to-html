import assert from "node:assert/strict";
import { test } from "vitest";
import {
  type WindowArrangement,
  emptyArrangement,
  parseArrangement,
  serializeArrangement,
} from "../../../src/frame/window-arrangement.ts";

const arrangement: WindowArrangement = {
  place: { left: 40, top: 80 },
  size: { width: 320, height: 420 },
};

test("an arrangement round-trips through its stored form", () => {
  assert.deepEqual(parseArrangement(serializeArrangement(arrangement)), arrangement);
  assert.deepEqual(parseArrangement(serializeArrangement(emptyArrangement)), null);
});

test("an unreadable or foreign stored value reads as nothing", () => {
  assert.equal(parseArrangement(null), null);
  assert.equal(parseArrangement("not json"), null);
  assert.equal(parseArrangement("[]"), null);
  assert.equal(parseArrangement('{"place":{"left":1}}'), null);
  assert.equal(parseArrangement('{"place":null,"size":{"width":"wide","height":2}}'), null);
});

test("a place without a size, or a size without a place, is kept", () => {
  assert.deepEqual(parseArrangement('{"place":{"left":1,"top":2},"size":null}'), {
    place: { left: 1, top: 2 },
    size: null,
  });
  assert.deepEqual(parseArrangement('{"place":null,"size":{"width":3,"height":4}}'), {
    place: null,
    size: { width: 3, height: 4 },
  });
});
