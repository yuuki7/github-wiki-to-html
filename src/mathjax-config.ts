// The MathJax configuration. Typeset (components/Typeset.tsx)
// puts this object on window.MathJax before it loads the
// MathJax startup script, so the configuration is in place
// when MathJax loads.

// A math item, in the shape the code below builds: its start
// and end, each on a text node.
interface MathItem {
  start: { node: Text; delim: string; n: number };
  end: { node: Text; delim: string; n: number };
}

// The pieces of the MathJax document that the code-math
// action below works with: the math item class, the TeX
// input processor, and the document's list of math items.
interface MathDocument {
  options: {
    MathItem: new (math: string, jax: object, display: boolean) => MathItem;
  };
  inputJax: { tex: object };
  math: { push: (item: MathItem) => void };
}

// The configuration itself, as MathJax reads it from
// window.MathJax.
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
    // the typeset article away. The shell typesets once the page is in place.
    typeset: false,
  },

  loader: {
    load: ["input/tex", "output/chtml"],
    // Font packages served beside MathJax: the base it resolves them
    // against, and the Euler extension's name, built from
    // output.fontExtensions below.
    paths: {
      fonts: "/assets/mathjax-fonts",
      "mathjax-euler-extension": "/assets/mathjax-euler-extension",
    },
  },

  tex: {
    // Authors write inline math as $...$, in addition to the
    // default \(...\).
    inlineMath: [
      ["\\(", "\\)"],
      ["$", "$"],
    ],
  },

  output: {
    // Use the Euler font.
    fontExtensions: ["mathjax-euler"],
  },

  options: {
    renderActions: {
      // GitHub code-math, $`...`$, arrives as a <code> between two "$" text
      // nodes, unreadable by the delimiter search: turn each into a math
      // item before it runs, and take the "$"s away.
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
