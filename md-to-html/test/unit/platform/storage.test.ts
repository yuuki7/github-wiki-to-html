import assert from "node:assert/strict";
import { test } from "vitest";
import {
  readLocalStorage,
  readSessionStorage,
  writeLocalStorage,
  writeSessionStorage,
} from "../../../src/platform/storage.ts";

// The storage helpers' contract: a written value reads back, a missing key
// is null, and absent or throwing storage never breaks the caller. Globals
// are installed per test so those cases can be staged.

interface Store {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

const globals = globalThis as unknown as Record<string, unknown>;

const install = (local: Store | undefined, session: Store | undefined) => {
  if (local === undefined) {
    delete globals["localStorage"];
  } else {
    globals["localStorage"] = local;
  }
  if (session === undefined) {
    delete globals["sessionStorage"];
  } else {
    globals["sessionStorage"] = session;
  }
};

const memoryStore = (): Store => {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
};

const throwingStore = (): Store => ({
  getItem: () => {
    throw new Error("storage unavailable");
  },
  setItem: () => {
    throw new Error("storage unavailable");
  },
});

test("a value written is read back, per store, and a missing key is null", () => {
  install(memoryStore(), memoryStore());
  try {
    writeLocalStorage("width", "320");
    writeSessionStorage("history", "[]");
    assert.equal(readLocalStorage("width"), "320");
    assert.equal(readSessionStorage("history"), "[]");
    assert.equal(readLocalStorage("never-written"), null);
    assert.equal(readSessionStorage("width"), null);
  } finally {
    install(undefined, undefined);
  }
});

test("storage that throws reads as null and writes are swallowed", () => {
  install(throwingStore(), throwingStore());
  try {
    assert.equal(readLocalStorage("width"), null);
    assert.equal(readSessionStorage("history"), null);
    writeLocalStorage("width", "320");
    writeSessionStorage("history", "[]");
  } finally {
    install(undefined, undefined);
  }
});

test("absent storage reads as null and writes are swallowed", () => {
  install(undefined, undefined);
  assert.equal(readLocalStorage("width"), null);
  assert.equal(readSessionStorage("history"), null);
  writeLocalStorage("width", "320");
  writeSessionStorage("history", "[]");
});
