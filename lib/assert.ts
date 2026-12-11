// An exhaustive switch helper: a value of type never has no
// case left to handle. Reaching it means a union gained a
// member without every switch over it being updated, which
// TypeScript reports at the call site.
export const assertNever = (value: never): never => {
  throw new Error(`unexpected value: ${JSON.stringify(value)}`);
};
