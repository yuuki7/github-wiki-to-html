// A function's results, computed once per key and shared by every
// caller: the first call starts the work, the others await the same
// promise. The page-data builders use it so that the head, the shell
// and the page of one route cannot render the same page three times.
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
