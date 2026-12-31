import { readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { splitHref } from "./product-backlog-identity.mjs";
import { unfencedPlanLines } from "./product-backlog-plan-reader.mjs";
import { BacklogError } from "./product-backlog-refusal.mjs";
import { splitSource } from "./product-backlog-source.mjs";

const limit = 250;

function* linkedFiles(line, planFile, home, homeAnchor) {
  const links =
    /\[[^\]]*\]\(\s*(?:<([^>]+)>|((?:[^()\s]|\([^()]*\))+))(?:\s+["'][^"']*["'])?\s*\)/g;
  for (const [, enclosed, plain] of line.matchAll(links)) {
    const { path, anchor } = splitHref(enclosed ?? plain);
    if (!path || isAbsolute(path) || /^[a-z][\w+.-]*:/i.test(path)) continue;
    const file = resolve(dirname(planFile), path);
    if (file === home && anchor && anchor === homeAnchor) continue;
    yield file;
  }
}

// Each spelling resolves to the same file whether found in the plan's prose
// or in a list item recording its disposition. Fenced examples count as neither.
function unsettledFiles({ source, planFile, home, homeAnchor }) {
  const { lines } = splitSource(source);
  const unfenced = unfencedPlanLines(lines);
  const named = new Set();
  const entries = new Set();
  let inSizes = false;
  let inItem = false;
  for (const [index, line] of lines.entries()) {
    if (!unfenced[index]) continue;
    if (/^#{1,2}\s/.test(line)) inSizes = /^## +File sizes\s*$/.test(line);
    inItem =
      inSizes &&
      (/^ {0,3}(?:[-+*]|\d+[.)])\s+/.test(line) ||
        (inItem && /^\s+\S/.test(line)));
    for (const file of linkedFiles(line, planFile, home, homeAnchor)) {
      if (file === planFile) continue;
      named.add(file);
      if (inItem) entries.add(file);
    }
  }
  return [...named].filter((file) => !entries.has(file));
}

function inside(root, file) {
  const path = relative(root, file);
  return path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path);
}

export function requirePlanFileSizes(root, plan) {
  const missing = [];
  const checkout = realpathSync(root);
  for (const file of unsettledFiles(plan)) {
    if (
      !inside(root, file) ||
      !statSync(file, { throwIfNoEntry: false })?.isFile()
    )
      continue;
    if (!inside(checkout, realpathSync(file))) continue;
    // Match the refactor check's wc -l, including for an unterminated last line.
    let lines = 0;
    for (const byte of readFileSync(file)) {
      if (byte === 10) lines += 1;
    }
    if (lines > limit) missing.push(`${relative(root, file)} (${lines} lines)`);
  }
  if (missing.length) {
    throw new BacklogError(
      `Cannot record ready. Files over ${limit} lines without entries:\n${missing.join(
        "\n",
      )}\nUnder ## File sizes in the plan, add a list item for each file recording its reorganization decision or stating that no slice edits it.`,
    );
  }
}
