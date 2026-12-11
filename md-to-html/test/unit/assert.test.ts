import assert from "node:assert/strict";
import { test } from "vitest";
import { assertNever } from "../../src/assert.ts";

test("assertNever reports the value it was handed", () => {
  assert.throws(
    () => assertNever({ kind: "unexpected" } as never),
    /unexpected value: \{"kind":"unexpected"\}/u,
  );
});
