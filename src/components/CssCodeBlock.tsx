import { Fragment } from "react";

type CssCodeBlockProps = {
  code: string;
};

type Token = {
  type:
    | "ws"
    | "comment"
    | "string"
    | "punct"
    | "hex"
    | "number"
    | "selector"
    | "custom-property"
    | "property"
    | "function"
    | "keyword"
    | "ident"
    | "text";
  value: string;
};

const CSS_KEYWORDS = new Set([
  "transparent",
  "inherit",
  "initial",
  "unset",
  "none",
  "auto",
  "currentcolor",
  "solid",
  "dashed",
  "dotted",
  "double",
  "groove",
  "ridge",
  "inset",
  "outset",
  "hidden",
  "normal",
  "bold",
]);

const CSS_FUNCTIONS = new Set([
  "rgba",
  "rgb",
  "hsl",
  "hsla",
  "var",
  "calc",
  "clamp",
  "min",
  "max",
  "url",
  "linear-gradient",
  "radial-gradient",
  "conic-gradient",
]);

/**
 * Small CSS tokenizer — enough to light up custom-property declarations,
 * selectors, hex values, numbers, comments, and punctuation. Not a full
 * parser; degrades gracefully on unexpected input.
 */
function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = code.length;

  while (i < n) {
    const rest = code.slice(i);

    const comment = rest.match(/^\/\*[\s\S]*?\*\//);
    if (comment) {
      tokens.push({ type: "comment", value: comment[0] });
      i += comment[0].length;
      continue;
    }

    const ws = rest.match(/^\s+/);
    if (ws) {
      tokens.push({ type: "ws", value: ws[0] });
      i += ws[0].length;
      continue;
    }

    const str = rest.match(/^"[^"\n]*"|^'[^'\n]*'/);
    if (str) {
      tokens.push({ type: "string", value: str[0] });
      i += str[0].length;
      continue;
    }

    if (/^[{};:,()]/.test(rest)) {
      tokens.push({ type: "punct", value: rest[0] });
      i += 1;
      continue;
    }

    const hex = rest.match(/^#[0-9a-fA-F]{3,8}\b/);
    if (hex) {
      tokens.push({ type: "hex", value: hex[0] });
      i += hex[0].length;
      continue;
    }

    const num = rest.match(
      /^-?\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|deg|ms|s|fr|ch)?/
    );
    if (num) {
      tokens.push({ type: "number", value: num[0] });
      i += num[0].length;
      continue;
    }

    const selector = rest.match(/^:[a-zA-Z][a-zA-Z0-9-]*|^\.[a-zA-Z][a-zA-Z0-9_-]*|^@[a-zA-Z-]+/);
    if (selector) {
      tokens.push({ type: "selector", value: selector[0] });
      i += selector[0].length;
      continue;
    }

    // Custom property: --foo-bar
    const customProp = rest.match(/^--[a-zA-Z][a-zA-Z0-9_-]*/);
    if (customProp) {
      tokens.push({ type: "custom-property", value: customProp[0] });
      i += customProp[0].length;
      continue;
    }

    // Identifier (regular property names, function names, keywords)
    const ident = rest.match(/^-?[a-zA-Z][a-zA-Z0-9_-]*/);
    if (ident) {
      const value = ident[0];
      const lower = value.toLowerCase();
      if (CSS_KEYWORDS.has(lower)) {
        tokens.push({ type: "keyword", value });
      } else if (CSS_FUNCTIONS.has(lower) && code[i + value.length] === "(") {
        tokens.push({ type: "function", value });
      } else {
        // Treat as a property name if followed by ":" (rough heuristic)
        const next = code.slice(i + value.length).match(/^\s*:/);
        tokens.push({
          type: next ? "property" : "ident",
          value,
        });
      }
      i += value.length;
      continue;
    }

    tokens.push({ type: "text", value: rest[0] });
    i += 1;
  }

  return tokens;
}

export default function CssCodeBlock({ code }: CssCodeBlockProps) {
  const tokens = tokenize(code);

  return (
    <pre className="code-block code-block--css" aria-label="CSS code">
      <code>
        {tokens.map((token, idx) => (
          <Fragment key={idx}>
            {token.type === "ws" ? (
              token.value
            ) : (
              <span className={`cbl-${token.type}`}>{token.value}</span>
            )}
          </Fragment>
        ))}
      </code>
    </pre>
  );
}
