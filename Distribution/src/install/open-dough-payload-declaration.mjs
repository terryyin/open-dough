// @ts-check
// The literal historical declaration language, read without running installers.
import { readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";

const includePrefix = 'source "$(dirname -- "${BASH_SOURCE[0]}")/';
const fragmentName = /^(Distribution\/)?src\/install\/[a-z0-9-]+-payload\.sh$/;
const pathName = /^[A-Za-z0-9_./-]+$/;
const parentComponent = /(^|\/)\.\.(\/|$)/;
const whitespace = /[ \t\r\v\f]+/;

/**
 * @typedef {{ outcome: "read", paths: string[] } |
 * { outcome: "unreadable", message: string }} DeclarationResult
 */

/**
 * Read an installer's managed_files array, including historical data-only
 * append fragments. Refuse the whole declaration rather than return a
 * partial path list when a declaration or composition is incomplete.
 * @param {string} installScript
 * @returns {DeclarationResult}
 */
export function readManagedFilesDeclaration(installScript) {
  /** @type {string[]} */
  const paths = [];
  let initialized = false;
  const active = new Set();

  /** @param {string} path @param {boolean} fragment @param {number} depth */
  function read(path, fragment, depth) {
    if (depth > 8 || active.has(path)) return false;
    active.add(path);
    let source;
    try {
      source = readFileSync(path, "utf8");
    } catch {
      return false;
    }
    let inside = false;
    for (const line of source.split("\n")) {
      if (/^[ \t\r\v\f]*(#.*)?$/.test(line)) continue;
      if (line === "managed_files=(" || line === "managed_files+=(") {
        if (inside) return false;
        if (line === "managed_files=(") {
          if (initialized) return false;
          initialized = true;
        } else if (!initialized) return false;
        inside = true;
        continue;
      }
      if (inside) {
        if (line === ")") {
          inside = false;
          continue;
        }
        const words = line.split(whitespace).filter(Boolean);
        if (
          words.some(
            (word) => !pathName.test(word) || parentComponent.test(word),
          )
        )
          return false;
        paths.push(...words);
        continue;
      }
      if (line.startsWith(includePrefix) && line.endsWith('"')) {
        const relative = line.slice(includePrefix.length, -1);
        if (fragmentName.test(relative)) {
          if (
            !initialized ||
            !read(join(dirname(path), relative), true, depth + 1)
          )
            return false;
          continue;
        }
      }
      if (fragment || /^managed_files[+=]/.test(line)) return false;
    }
    active.delete(path);
    return !inside;
  }

  if (
    !read(installScript, false, 0) ||
    !initialized ||
    !paths.includes("dough-update/SKILL.md")
  )
    return {
      outcome: "unreadable",
      message: `Cannot read managed payload declaration: ${installScript}`,
    };
  return { outcome: "read", paths };
}

// CLI invocations from a temporary checkout can use a platform path alias
// (macOS /var, for example) while Node resolves the module to its real path.
function isDirectEntry() {
  if (!process.argv[1]) return false;
  try {
    return (
      realpathSync(new URL(import.meta.url)) === realpathSync(process.argv[1])
    );
  } catch {
    return false;
  }
}

if (isDirectEntry()) {
  const result = readManagedFilesDeclaration(process.argv[2]);
  if (result.outcome === "unreadable") {
    console.error(result.message);
    process.exitCode = 1;
  } else {
    console.log(result.paths.join("\n"));
  }
}
