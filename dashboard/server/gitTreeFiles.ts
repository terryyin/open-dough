// Files at one Git tree object, read literally: every blob path it tracks, or
// one path's text. Story review results, review file text, file-anchored
// follow-ups and Project Intent browsing share these rules.
import { gitProblem, runGit, type GitCall } from "./gitRunner.ts";

const outputLimit = 64 * 1024 * 1024;
const localObjects = { GIT_NO_LAZY_FETCH: "1" };

// The metadata and literal path in one NUL-delimited Git tree record.
export function gitTreeEntry(record: string) {
  const match = /^(\d+) (\S+) ([0-9a-f]+)\t/.exec(record);
  if (match === null) return undefined;
  const [metadata, mode, type, object] = match;
  if (mode === undefined || type === undefined || object === undefined)
    return undefined;
  return { mode, type, object, path: record.slice(metadata.length) };
}

export async function trackedFiles(
  repository: string,
  tree: string,
  signal: AbortSignal,
  directory?: string,
): Promise<string[]> {
  const { stdout, stderr } = await runGit(
    [
      "--literal-pathspecs",
      "ls-tree",
      "--full-tree",
      "-r",
      "-z",
      tree,
      ...(directory === undefined ? [] : ["--", `${directory}/`]),
    ],
    { cwd: repository, signal, maxBuffer: outputLimit, env: localObjects },
  );
  const entries = stdout.split("\0");
  if (stderr !== "" || entries.pop() !== "")
    throw new Error("Incomplete Git tree listing.");
  return entries.flatMap((record) => {
    const entry = gitTreeEntry(record);
    if (
      entry === undefined ||
      (entry.type !== "blob" && entry.type !== "commit")
    )
      throw new Error("Unexpected Git tree entry.");
    return entry.type === "blob" ? [entry.path] : [];
  });
}

// cat-file --batch prints a header, that many UTF-8 bytes, then a newline.
export function printedBlobs(printed: string): ReadonlyMap<string, string> {
  const bytes = Buffer.from(printed, "utf8");
  const blobs = new Map<string, string>();
  let at = 0;
  while (at < bytes.length) {
    const headerEnd = bytes.indexOf("\n", at);
    if (headerEnd === -1) break;
    const [object = "", type, size] = bytes
      .toString("utf8", at, headerEnd)
      .split(" ");
    if (type !== "blob") break;
    const end = headerEnd + 1 + Number(size);
    blobs.set(object, bytes.toString("utf8", headerEnd + 1, end));
    at = end + 1;
  }
  return blobs;
}

export type SideRead =
  | { readonly kind: "absent" }
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "unavailable"; readonly explanation: string };

export async function regularFilesInTreeDirectory(
  tree: string,
  directory: string,
  call: GitCall,
): Promise<readonly { name: string; sha: string }[]> {
  const { stdout } = await runGit(
    [
      "--literal-pathspecs",
      "ls-tree",
      "--full-tree",
      "-z",
      tree,
      "--",
      `${directory}/`,
    ],
    { ...call, env: { ...call.env, ...localObjects } },
  );
  const records = stdout.split("\0");
  if (records.pop() !== "") throw new Error("Incomplete Git tree listing.");
  return records.flatMap((record) => {
    const entry = gitTreeEntry(record);
    if (entry === undefined) throw new Error("Unexpected Git tree entry.");
    if (entry.type !== "blob" || !/^100\d{3}$/.test(entry.mode)) return [];
    const name = entry.path.slice(directory.length + 1);
    return !name || name.includes("/") ? [] : [{ name, sha: entry.object }];
  });
}

// Text of one path at one tree object, or why that side cannot supply text.
export async function textAtTree(
  repository: string,
  tree: string,
  filePath: string,
  signal: AbortSignal,
): Promise<SideRead> {
  try {
    const { stdout: listed } = await runGit(
      [
        "--literal-pathspecs",
        "ls-tree",
        "--full-tree",
        "-z",
        tree,
        "--",
        filePath,
      ],
      { cwd: repository, signal, maxBuffer: outputLimit, env: localObjects },
    );
    if (listed === "") return { kind: "absent" };
    const entry = gitTreeEntry(listed.slice(0, listed.indexOf("\0")));
    if (entry === undefined)
      return {
        kind: "unavailable",
        explanation:
          "The file's text could not be read: unexpected tree entry.",
      };
    if (entry.path !== filePath) return { kind: "absent" };
    if (entry.type !== "blob")
      return {
        kind: "unavailable",
        explanation: "The path is not a file at that revision.",
      };
    const { stdout } = await runGit(["cat-file", "blob", entry.object], {
      cwd: repository,
      signal,
      maxBuffer: outputLimit,
      env: localObjects,
    });
    if (stdout.includes("\0"))
      return {
        kind: "unavailable",
        explanation: "The file has no textual content at that revision.",
      };
    return { kind: "text", text: stdout };
  } catch (error) {
    return {
      kind: "unavailable",
      explanation: `The file's text could not be read: ${gitProblem(error)}`,
    };
  }
}
