// Memoized async results by caller-supplied key, shared across callers;
// failures stay cached. Page-data builders use it so head, shell and page
// build once.
export const memoize = <Args extends unknown[], Result>(
  compute: (...args: Args) => Promise<Result>,
  keyOf: (...args: Args) => string,
): ((...args: Args) => Promise<Result>) => {
  const cache = new Map<string, Promise<Result>>();
  return (...args) => {
    const key = keyOf(...args);
    let result = cache.get(key);
    if (!result) {
      result = compute(...args);
      cache.set(key, result);
    }
    return result;
  };
};
