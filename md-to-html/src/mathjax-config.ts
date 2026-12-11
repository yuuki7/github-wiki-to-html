// The MathJax configuration. The Typeset component puts this
// object on window.MathJax before it loads the MathJax startup
// script, so the configuration is in place when MathJax loads.

// Minimal hand-written shapes for the MathJax objects this config touches.
interface MathItem {
  start: { node: Text; delim: string; n: number };
  end: { node: Text; delim: string; n: number };
}

interface MathDocument {
  options: {
    MathItem: new (math: string, jax: object, display: boolean) => MathItem;
  };
  inputJax: { tex: object };
  math: { push: (item: MathItem) => void };
}

export interface MathJaxConfig {
  startup: { typeset: boolean };
  loader: { load: string[]; paths: Record<string, string> };
  tex: { inlineMath: [string, string][] };
  output: { fontExtensions: string[] };
  options: {
    renderActions: {
      findCodeMath: [number, (doc: MathDocument) => void, string, boolean];
    };
  };
}

export const mathJaxConfig: MathJaxConfig = {
  startup: {
    // MathJax does not typeset on its own: on a full load it races hydration
    // and a warm cache can make it finish first, after which hydration throws
    // the typeset article away. The Typeset component typesets after hydration.
    typeset: false,
  },

  loader: {
    load: ["input/tex", "output/chtml"],
    // Local font packages: the base MathJax resolves fonts against, and the
    // Euler extension beside it.
    paths: {
      fonts: "/assets/mathjax-fonts",
      "mathjax-euler-extension": "/assets/mathjax-euler-extension",
    },
  },

  tex: {
    // Inline math: $...$ for authors, keeping the default \(...\)
    // alongside.
    inlineMath: [
      ["\\(", "\\)"],
      ["$", "$"],
    ],
  },

  output: {
    fontExtensions: ["mathjax-euler"],
  },

  options: {
    renderActions: {
      // GitHub code-math $`...`$: convert each inline <code> between "$"s to
      // a math item at priority 9, before the delimiter search runs, and
      // strip the "$"s.
      findCodeMath: [
        9,
        (doc) => {
          const convert = (code: Element): void => {
            if (code.closest("pre")) {
              return;
            }

            const before = code.previousSibling;
            const after = code.nextSibling;
            if (!(before instanceof Text)) {
              return;
            }
            if (!(after instanceof Text)) {
              return;
            }
            if (!before.textContent.endsWith("$")) {
              return;
            }
            if (!after.textContent.startsWith("$")) {
              return;
            }

            before.textContent = before.textContent.slice(0, -1);
            after.textContent = after.textContent.slice(1);

            const math = new doc.options.MathItem(code.textContent ?? "", doc.inputJax.tex, false);
            const text = document.createTextNode("");
            const parent = code.parentNode;
            if (!parent) {
              return;
            }
            parent.replaceChild(text, code);
            math.start = { node: text, delim: "", n: 0 };
            math.end = { node: text, delim: "", n: 0 };
            doc.math.push(math);
          };
          for (const code of document.querySelectorAll("code")) {
            convert(code);
          }
        },
        "",
        false,
      ],
    },
  },
};
