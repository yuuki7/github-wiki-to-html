// A comment block must be followed directly by code: a leftover doc block or a
// stray note above a blank line reads as if it belonged to what comes next.
// Runs of comments on consecutive lines count as one block; a single comment
// trailing code on the same line is attached to it already; the file's first
// block is the module header and may be followed by a blank line.

/** One comment or code token, as the linter's source code exposes it. */
export interface Token {
  type: string;
  value: string;
  range: readonly [number, number];
  loc: { start: { line: number }; end: { line: number } };
}

const closingPunctuators = new Set(["}", "]", ")"]);

/** The first comment of every block that no code follows directly. */
export function findDetachedComments(
  comments: readonly Token[],
  codeTokens: readonly Token[],
): Token[] {
  const detached: Token[] = [];
  let index = 0;
  while (index < comments.length) {
    // One block: comments with no blank line between them.
    let end = index;
    while (
      end + 1 < comments.length &&
      comments[end + 1]!.loc.start.line <= comments[end]!.loc.end.line + 1
    ) {
      end += 1;
    }
    const first = comments[index]!;
    const last = comments[end]!;
    const before = codeTokens.filter((token) => token.range[1] <= first.range[0]).at(-1);
    const next = codeTokens.find((token) => token.range[0] >= last.range[1]);

    // The module header may stand off from the code, but a file holding
    // nothing else has no header: the block is a leftover like any other.
    const header = before === undefined && next !== undefined;

    // Only a lone trailing comment is attached to the code before it; a
    // following comment in the same block must attach to what comes next.
    const trailing =
      end === index && before !== undefined && before.loc.end.line === first.loc.start.line;

    // A closing punctuator is not code the comment can belong to: a doc
    // block left at the end of an interface documents a removed member.
    const attached =
      next !== undefined &&
      next.loc.start.line <= last.loc.end.line + 1 &&
      !(next.type === "Punctuator" && closingPunctuators.has(next.value));
    if (!header && !trailing && !attached) {
      // A block that starts as a trailing comment is reported at the comment
      // that rides on it, not at the trailing comment itself.
      const startsTrailing =
        end > index && before !== undefined && before.loc.end.line === first.loc.start.line;
      detached.push(startsTrailing ? comments[index + 1]! : first);
    }
    index = end + 1;
  }
  return detached;
}

const rule = {
  meta: {
    type: "suggestion",
    docs: { description: "A comment block is followed directly by code" },
    messages: { detached: "A comment block must be followed directly by code." },
    schema: [],
  },
  create(context: {
    sourceCode: { ast: { tokens: Token[] }; getAllComments(): Token[] };
    report(descriptor: { loc: Token["loc"]; messageId: string }): void;
  }) {
    const source = context.sourceCode;
    return {
      Program() {
        for (const comment of findDetachedComments(source.getAllComments(), source.ast.tokens)) {
          context.report({ loc: comment.loc, messageId: "detached" });
        }
      },
    };
  },
};

export default {
  meta: { name: "comment-rules" },
  rules: { "no-detached-comment": rule },
};
