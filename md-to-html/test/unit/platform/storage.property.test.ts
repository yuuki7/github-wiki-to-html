import assert from "node:assert/strict";
import { test } from "vitest";
import fc from "fast-check";
import {
  readLocalStorage,
  readSessionStorage,
  writeLocalStorage,
  writeSessionStorage,
} from "../../../src/platform/storage.ts";

interface Store {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

const globals = globalThis as unknown as Record<string, unknown>;

const memoryStore = (): Store => {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
};

const withStores = (run: () => void) => {
  globals["localStorage"] = memoryStore();
  globals["sessionStorage"] = memoryStore();
  try {
    run();
  } finally {
    delete globals["localStorage"];
    delete globals["sessionStorage"];
  }
};

test("a value written is read back, in either store, for any key and value", () => {
  fc.assert(
    fc.property(fc.string(), fc.string(), (key, value) => {
      withStores(() => {
        writeLocalStorage(key, value);
        assert.equal(readLocalStorage(key), value);
        assert.equal(readSessionStorage(key), null);
        writeSessionStorage(key, value);
        assert.equal(readSessionStorage(key), value);
      });
    }),
  );
});

test("the last write wins, and an unwritten key reads as null beside written ones", () => {
  fc.assert(
    fc.property(
      fc.string(),
      fc.string(),
      fc.string(),
      fc.string(),
      (key, first, second, otherKey) => {
        withStores(() => {
          writeLocalStorage(key, first);
          writeLocalStorage(key, second);
          assert.equal(readLocalStorage(key), second);
          fc.pre(otherKey !== key);
          assert.equal(readLocalStorage(otherKey), null);
        });
      },
    ),
  );
});
