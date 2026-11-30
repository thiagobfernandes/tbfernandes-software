import { createElement as element } from "react";

/** MathML for the LaTeX subset used in the editorial manifest. */
export function MathFormula({ tex }: { tex: string }) {
  const tokens =
    tex.match(
      /\\frac\{[^{}]+\}\{[^{}]+\}|\\sqrt\{[^{}]+\}|[\w]+\^\{[^{}]+\}|\\times|\d+(?:,\d+)?|[a-z]+|[^\s]/gi,
    ) ?? [];
  const atom = (value: string) =>
    element(/^\d/.test(value) ? "mn" : "mi", null, value);
  const nodes = tokens.map((token, key) => {
    const groups = [...token.matchAll(/\{([^{}]+)\}/g)].map((match) =>
      atom(match[1]),
    );
    if (token.startsWith("\\frac")) return element("mfrac", { key }, ...groups);
    if (token.startsWith("\\sqrt")) return element("msqrt", { key }, ...groups);
    if (token.includes("^"))
      return element("msup", { key }, atom(token.split("^")[0]), ...groups);
    if (/^[\da-z]/i.test(token)) return element("mrow", { key }, atom(token));
    return element("mo", { key }, token === "\\times" ? "×" : token);
  });
  return element(
    "math",
    { display: "block", "aria-label": tex, className: "my-5 text-xl" },
    element("mrow", null, ...nodes),
  );
}
