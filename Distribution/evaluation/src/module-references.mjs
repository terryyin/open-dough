// Module references: the literal relative module specifiers a JavaScript
// module's executable code names, through `import … from "./…"`,
// `export … from "../…"`, `import "./…"`, `import("./…")` with a literal path,
// or a literal relative `.mjs` path given to
// `new URL("./….mjs", import.meta.url)`, which a module uses to spawn a script
// or register a Git driver. Template literal text is data, such as the source
// of a generated project, and comments, including JSDoc import types, never
// load modules, so references written in either are not returned. Throws on
// an unterminated literal.
const relativeImport =
  /(?:\bfrom|^\s*import|\bimport\s*\()\s*["'](\.{1,2}\/[^"']+)["']/gmu;
const spawnedScript =
  /\bnew URL\(\s*["'](\.{1,2}\/[^"']+\.mjs)["']\s*,\s*import\.meta\.url/gu;
// A `/` after one of these, or after a keyword below, starts a regular
// expression literal rather than a division.
const beforeRegExp = new Set("(,=:[!&|?{};+-*%<>~^".split(""));
const regExpKeyword =
  /\b(?:return|typeof|case|do|else|in|of|new|delete|void|throw|yield|await)$/u;

// `source` with template text and comments blanked, keeping line breaks
// and `${…}` expressions, so the patterns above see only executable imports.
function withoutTemplatesAndComments(source, file) {
  const out = source.split("");
  // Each entry is the brace depth of an open `${…}` expression.
  const expressions = [];
  let inTemplate = false;
  let previous = "";
  let index = 0;
  // Moves past the string or regular expression literal opening at index.
  const skipQuoted = (quote) => {
    const start = index;
    let inClass = false;
    index += 1;
    while (inClass || source[index] !== quote) {
      if (index >= source.length || source[index] === "\n")
        throw new Error(
          `unterminated ${quote} literal in ${file}:${source.slice(0, start).split("\n").length}`,
        );
      if (source[index] === "\\") index += 1;
      else if (quote === "/" && source[index] === "[") inClass = true;
      else if (quote === "/" && source[index] === "]") inClass = false;
      index += 1;
    }
    index += 1;
  };
  while (index < source.length) {
    const char = source[index];
    if (inTemplate) {
      if (char === "`") {
        inTemplate = false;
        previous = "`";
        index += 1;
      } else if (char === "$" && source[index + 1] === "{") {
        inTemplate = false;
        expressions.push(0);
        previous = "{";
        index += 2;
      } else {
        const width = char === "\\" ? 2 : 1;
        for (let at = index; at < index + width && at < source.length; at += 1)
          if (out[at] !== "\n") out[at] = " ";
        index += width;
      }
      continue;
    }
    if (char === "/" && source[index + 1] === "/") {
      while (index < source.length && source[index] !== "\n") {
        out[index] = " ";
        index += 1;
      }
    } else if (char === "/" && source[index + 1] === "*") {
      const end = source.indexOf("*/", index + 2);
      if (end < 0) throw new Error(`unterminated comment in ${file}`);
      while (index < end + 2) {
        if (out[index] !== "\n") out[index] = " ";
        index += 1;
      }
    } else if (char === '"' || char === "'") {
      skipQuoted(char);
      previous = char;
    } else if ((char === "+" || char === "-") && source[index + 1] === char) {
      // A postfix update ends an operand. Treat the pair as one token so its
      // final + or - does not incorrectly make the next division a regexp.
      previous = char + char;
      index += 2;
    } else if (
      char === "/" &&
      (previous === "" ||
        beforeRegExp.has(previous) ||
        regExpKeyword.test(
          source.slice(Math.max(0, index - 8), index).trimEnd(),
        ))
    ) {
      skipQuoted("/");
      previous = "/";
    } else if (char === "`") {
      inTemplate = true;
      index += 1;
    } else {
      if (expressions.length > 0) {
        const depth = expressions.length - 1;
        if (char === "{") expressions[depth] += 1;
        if (char === "}") {
          if (expressions[depth] === 0) {
            expressions.pop();
            inTemplate = true;
            index += 1;
            continue;
          }
          expressions[depth] -= 1;
        }
      }
      if (!/\s/u.test(char)) previous = char;
      index += 1;
    }
  }
  if (inTemplate || expressions.length > 0)
    throw new Error(`unterminated template literal in ${file}`);
  return out.join("");
}

// Each literal relative specifier `source` (read from `file`, named in
// errors) references, in source order: imports first, then spawned scripts.
export function moduleReferences(source, file) {
  const code = withoutTemplatesAndComments(source, file);
  return [relativeImport, spawnedScript].flatMap((pattern) =>
    [...code.matchAll(pattern)].map(([, specifier]) => specifier),
  );
}
