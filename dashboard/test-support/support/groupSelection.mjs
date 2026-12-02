import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { browserGroupSelection } from "./browserTestGroups.mjs";
import { selectedFiles } from "./testFiles.mjs";

const dashboard = fileURLToPath(new URL("../../", import.meta.url));

// A dashboard group runs only specs that import Vitest; its command refuses
// any other selected spec. `file` is absolute or relative to `dashboard/`.
const vitestImport = /^import\s[^;]*?\sfrom\s+["']vitest["'];?$/m;

/** @param {string} file */
export function isVitestFile(file) {
  return vitestImport.test(readFileSync(path.resolve(dashboard, file), "utf8"));
}

export function groupFiles(group, split) {
  const { directory } = group;
  return selectedFiles(directory, split, browserGroupSelection(group)).map(
    (label) => ({ file: path.resolve(fileURLToPath(directory), label), label }),
  );
}

// File and title filters use the same patterns as Playwright, including
// /pattern/flags. Stateful flags are immaterial for independent matches.
function filterPattern(source) {
  const literal = /^\/(.*)\/([gi]*)$/.exec(source);
  return literal
    ? new RegExp(literal[1], literal[2].replace("g", ""))
    : new RegExp(source, "i");
}

export function groupArguments(argv) {
  const files = [];
  let grep, grepInvert, workers, project;
  let list = false;
  let allowEmpty = false;
  let positional = false;
  const unsupportedOptions = [];
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (positional || !arg.startsWith("-")) {
      const location = /^(.*?):(\d+)(?::(\d+))?$/.exec(arg);
      files.push({
        pattern: filterPattern(location?.[1] ?? arg),
        line: location ? Number(location[2]) : undefined,
        column: location?.[3] === undefined ? undefined : Number(location[3]),
      });
      continue;
    }
    if (arg === "--") {
      positional = true;
      continue;
    }
    if (arg === "--list") {
      list = true;
      continue;
    }
    if (arg === "--pass-with-no-tests") {
      allowEmpty = true;
      continue;
    }
    const equals = arg.indexOf("=");
    const key = equals < 0 ? arg : arg.slice(0, equals);
    if (
      ![
        "-g",
        "--grep",
        "-G",
        "--grep-invert",
        "-j",
        "--workers",
        "--reporter",
        "--project",
      ].includes(key)
    ) {
      unsupportedOptions.push(key);
      continue;
    }
    const value = equals < 0 ? argv[++index] : arg.slice(equals + 1);
    if (!value) throw new Error(`${key} needs a value.`);
    if (key === "-g" || key === "--grep") grep = filterPattern(value);
    else if (key === "-G" || key === "--grep-invert")
      grepInvert = filterPattern(value);
    else if (key === "-j" || key === "--workers") workers = value;
    else if (key === "--project") project = value;
    // A `--reporter` value yields to the group run's own reporters.
  }
  return {
    files,
    grep,
    grepInvert,
    workers,
    project,
    list,
    allowEmpty,
    unsupportedOptions,
  };
}

function fileMatches(entry, { pattern }) {
  return pattern.test(entry.file);
}

export function matchesGroupFile(entry, args) {
  return (
    args.files.length === 0 ||
    args.files.some((filter) => fileMatches(entry, filter))
  );
}

export function matchesVitestCase(entry, args, title, location) {
  const grepTitle = `chromium ${entry.label} ${title}`;
  return (
    (args.grep?.test(grepTitle) ?? true) &&
    !(args.grepInvert?.test(grepTitle) ?? false) &&
    (args.files.length === 0 ||
      args.files.some(
        (filter) =>
          fileMatches(entry, filter) &&
          (filter.line === undefined || filter.line === location?.line) &&
          (filter.column === undefined || filter.column === location?.column),
      ))
  );
}
