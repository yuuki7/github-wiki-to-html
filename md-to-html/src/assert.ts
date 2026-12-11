// Exhaustiveness guard: a new union member fails compilation at unhandled
// switches; reaching this at runtime means a value bypassed the types.
export const assertNever = (value: never): never => {
  throw new Error(`unexpected value: ${JSON.stringify(value)}`);
};
