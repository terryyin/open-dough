import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, isAbsolute, parse, relative, resolve, sep } from "node:path";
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

// A short name is usable only when all its matches refer to one tracked
// file. A stem and another file's full name can collide, too.
function trackedNames(root) {
  const result = spawnSync("git", ["ls-files", "-z"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: Infinity,
  });
  if (result.status !== 0) {
    // At the project root .git may be a directory or a linked worktree file.
    if (!existsSync(resolve(root, ".git")) && !process.env.GIT_DIR)
      return undefined;
    const reason =
      result.error?.message ||
      result.stderr?.trim() ||
      result.signal ||
      result.status;
    throw new BacklogError(
      `Cannot record ready. Failed to list tracked files with git ls-files: ${reason}`,
    );
  }
  const names = new Map();
  for (const path of result.stdout.split("\0")) {
    if (!path) continue;
    const { base, name } = parse(path);
    for (const key of [base, name]) {
      const ambiguous = names.has(key) && names.get(key) !== path;
      names.set(key, ambiguous ? undefined : path);
    }
  }
  return names;
}

function* codeFiles(line, root, names) {
  if (!names) return;
  for (const [, , text] of line.matchAll(
    /(?<!`)(`+)(?!`)(.+?)(?<!`)\1(?!`)/g,
  )) {
    const name = text.trim();
    const path = name.includes("/") ? name : names.get(name);
    if (path && !isAbsolute(path)) yield resolve(root, path);
  }
}

// Each spelling resolves to the same file whether found in the plan's prose
// or in a list item recording its disposition. Fenced examples count as neither.
function unsettledFiles({ source, planFile, home, homeAnchor }, root, names) {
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
    for (const file of [
      ...linkedFiles(line, planFile, home, homeAnchor),
      ...codeFiles(line, root, names),
    ]) {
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
  const names = plan.source.includes("`") ? trackedNames(root) : undefined;
  for (const file of unsettledFiles(plan, root, names)) {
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
