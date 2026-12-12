/**
 * The error a build fails with on purpose: bad input, an unsupported
 * translation, an unsafe output path. Callers can tell it apart from a bug
 * or a library error by its class.
 * @packageDocumentation
 */
export class WikiError extends Error {}
