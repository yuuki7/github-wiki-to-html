// A comment block must be followed directly by code: a leftover doc block or a
// stray note above a blank line reads as if it belonged to what comes next.
// Runs of comments on consecutive lines count as one block; a comment trailing
// code on the same line is attached to it already; the file's first block is
// the module header and may be followed by a blank line.

interface Comment {
  type: string;
  loc: { start: { line: number }; end: { line: number } };
}

interface Token {
  type: string;
  loc: { start: { line: number }; end: { line: number } };
}

function isComment(token: Token): boolean {
  return token.type === "Line" || token.type === "Block";
}

const rule = {
  meta: {
    type: "suggestion",
    docs: { description: "A comment block is followed directly by code" },
    messages: { detached: "A comment block must be followed directly by code." },
    schema: [],
  },
  create(context: {
    sourceCode: {
      getAllComments(): Comment[];
      getTokenBefore(token: Comment, options: { includeComments: boolean }): Token | null;
      getTokenAfter(token: Comment, options: { includeComments: boolean }): Token | null;
    };
    report(descriptor: { loc: Comment["loc"]; messageId: string }): void;
  }) {
    const source = context.sourceCode;
    return {
      Program() {
        const comments = source.getAllComments();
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
          const before = source.getTokenBefore(first, { includeComments: true });
          const next = source.getTokenAfter(last, { includeComments: true });
          const trailing = before !== null && before.loc.end.line === first.loc.start.line;
          // The file's first block is the module header: anything may follow.
          const header = before === null;
          const attached =
            next !== null && !isComment(next) && next.loc.start.line <= last.loc.end.line + 1;
          if (!header && !trailing && !attached) {
            context.report({ loc: first.loc, messageId: "detached" });
          }
          index = end + 1;
        }
      },
    };
  },
};

export default {
  meta: { name: "comment-rules" },
  rules: { "no-detached-comment": rule },
};
