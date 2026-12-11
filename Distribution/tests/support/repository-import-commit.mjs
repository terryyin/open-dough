// @ts-check
// Native Git's commit identity, data message, and path encoding used by fast-import.
import {
  exec,
  execWithInput,
} from "../../src/skills/dough-execute-plan/scripts/publication-git.mjs";
/** @typedef {import("./repositoryTestData.mjs").RepositoryRevision} RepositoryRevision */

// Use Git's own identity/date parser instead of interpreting timestamps or
// sanitizing identity names in the fixture. A repeated identity/date pair
// costs one call for the entire import.
/** @param {string} cwd */
export function identityReader(cwd) {
  /** @type {Map<string, { author: string, committer: string }>} */
  const cached = new Map();
  return async (/** @type {NodeJS.ProcessEnv} */ env) => {
    const key = JSON.stringify([
      env.GIT_AUTHOR_NAME,
      env.GIT_AUTHOR_EMAIL,
      env.GIT_AUTHOR_DATE,
      env.GIT_COMMITTER_NAME,
      env.GIT_COMMITTER_EMAIL,
      env.GIT_COMMITTER_DATE,
    ]);
    const held = cached.get(key);
    if (held) return held;
    const { stdout } = await exec("git", ["var", "-l"], { cwd, env });
    const read = (/** @type {string} */ name) => {
      const prefix = `${name}=`;
      const value = stdout.split("\n").find((line) => line.startsWith(prefix));
      if (!value) throw new Error(`Git did not report ${name}`);
      return value.slice(prefix.length);
    };
    const identity = {
      author: read("GIT_AUTHOR_IDENT"),
      committer: read("GIT_COMMITTER_IDENT"),
    };
    cached.set(key, identity);
    return identity;
  };
}

/** Fast-import's quoted path accepts Git's C-style escaping. Encode control
 * and non-ASCII bytes as octal, leaving ordinary filename bytes alone.
 * @param {string} path
 */
export function quotedPath(path) {
  return `"${Array.from(Buffer.from(path), (byte) =>
    byte < 32 || byte >= 127 || byte === 34 || byte === 92
      ? `\\${byte.toString(8).padStart(3, "0")}`
      : String.fromCharCode(byte),
  ).join("")}"`;
}

/** Git commit -m cleans whitespace; use native stripspace for a message
 * that isn't already in that shape. commit-tree -m (explicit parents)
 * retains the supplied message with its final newline.
 * @param {string} cwd
 * @param {string} message
 * @param {RepositoryRevision} revision
 */
export async function importMessage(cwd, message, revision) {
  const ended = message.endsWith("\n") ? message : `${message}\n`;
  if (
    revision.parents !== undefined ||
    (message.length && !/(^\s|[ \t\r\v\f](?:\n|$)|\n\n\n|\n\n$)/.test(message))
  )
    return ended;
  return (await execWithInput("git", ["stripspace"], { cwd }, ended)).stdout;
}
