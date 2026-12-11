import assert from "node:assert/strict";
import { test } from "vitest";
import fc from "fast-check";
import { memoize } from "../../../src/platform/memoize.ts";

test("one computation per key, shared by every caller", async () => {
  const calls: string[] = [];
  const twice = memoize(
    async (key: string) => {
      calls.push(key);
      return key.length;
    },
    (key) => key,
  );
  // Concurrent callers share the first call's promise.
  const [a, b] = await Promise.all([twice("ab"), twice("ab")]);
  assert.equal(a, 2);
  assert.equal(b, 2);
  assert.deepEqual(calls, ["ab"]);
  // A later caller reads the same result without recomputing.
  assert.equal(await twice("ab"), 2);
  assert.deepEqual(calls, ["ab"]);
  // Another key is another computation.
  assert.equal(await twice("abc"), 3);
  assert.deepEqual(calls, ["ab", "abc"]);
});

test("a failed computation stays the key's result, as the cached promise", async () => {
  let calls = 0;
  const failing = memoize(
    async (): Promise<never> => {
      calls += 1;
      throw new Error("boom");
    },
    () => "key",
  );
  await assert.rejects(failing(), /boom/u);
  await assert.rejects(failing(), /boom/u);
  assert.equal(calls, 1);
});

test("over any sequence of keys, each distinct key computes exactly once", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.array(fc.constantFrom("a", "b", "c", "d"), { maxLength: 40 }),
      async (keys) => {
        const calls: string[] = [];
        const compute = memoize(
          async (key: string) => {
            calls.push(key);
            return key.toUpperCase();
          },
          (key) => key,
        );
        const results = await Promise.all(keys.map((key) => compute(key)));
        assert.deepEqual(
          results,
          keys.map((key) => key.toUpperCase()),
        );
        assert.deepEqual(calls, [...new Set(keys)]);
      },
    ),
  );
});
