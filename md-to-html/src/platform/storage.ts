// Web Storage access that never throws: unavailable storage reads as
// missing and writes are dropped.

const readFrom = (kind: "local" | "session", key: string): string | null => {
  try {
    const store = kind === "local" ? globalThis.localStorage : globalThis.sessionStorage;
    return store?.getItem(key) ?? null;
  } catch {
    return null;
  }
};

const writeTo = (kind: "local" | "session", key: string, value: string): void => {
  try {
    const store = kind === "local" ? globalThis.localStorage : globalThis.sessionStorage;
    store?.setItem(key, value);
  } catch {}
};

export const readLocalStorage = (key: string): string | null => readFrom("local", key);

export const writeLocalStorage = (key: string, value: string): void => writeTo("local", key, value);

export const readSessionStorage = (key: string): string | null => readFrom("session", key);

export const writeSessionStorage = (key: string, value: string): void =>
  writeTo("session", key, value);
