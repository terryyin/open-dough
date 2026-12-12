// `cursor-agent models` prints a preamble, then one bullet per model:
// `* <id>`, `- <id>`, or `<id> (<note>)`. `(default)` marks the current
// default and is not a display name. A different parenthetical is the name.
// It needs no workspace. Effort variants are projected from listed ids into
// base models with per-model efforts. Some names end with U+200B, which
// `String.prototype.trim` keeps.
import type { ExecException } from "node:child_process";
import type { LaunchHostOptions } from "../../../src/launchHostOptions.ts";
import { execCursor } from "./exec.ts";
import { projectCursorModels } from "./modelIds.ts";

const modelLine = /^[*+-]\s+(\S+)(?:\s+\(([^)]*)\))?\s*$/u;

export function listedCursorModels(
  stdout: string,
): { model: string; name: string }[] {
  const listed: { model: string; name: string }[] = [];
  for (const line of stdout.split(/\r?\n/u)) {
    const match = modelLine.exec(line.trim());
    if (match?.[1] === undefined) continue;
    const model = match[1].replace(/[\s\u200B]+$/u, "");
    if (model === "") continue;
    const note = match[2]?.replace(/[\s\u200B]+$/u, "");
    const name =
      note !== undefined && note !== "" && note.toLowerCase() !== "default"
        ? note
        : model;
    listed.push({ model, name });
  }
  return listed;
}

// Only these messages are safe to send to the browser. Native output can
// contain credentials or machine details.
export class CursorModelLookupError extends Error {
  readonly recovery: string | undefined;

  constructor(reason: string, recovery?: string) {
    super(reason);
    this.recovery = recovery;
  }
}

function commandFailure(
  error: ExecException,
  stderr: string,
  signal: AbortSignal,
): CursorModelLookupError {
  if (
    signal.reason instanceof DOMException &&
    signal.reason.name === "TimeoutError"
  )
    return new CursorModelLookupError(
      "Grok Build CLI timed out while listing models.",
    );
  if (error.code === "ENOENT")
    return new CursorModelLookupError(
      "Intent could not find cursor-agent on its PATH.",
      "Check the Grok Build CLI installation, then retry.",
    );
  if (error.code === "EACCES")
    return new CursorModelLookupError(
      "Intent did not have permission to run cursor-agent.",
      "Check the executable permissions, then retry.",
    );
  if (/^(?:Error:\s*)?Authentication required\b/imu.test(stderr))
    return new CursorModelLookupError(
      "Grok Build CLI requires sign-in.",
      "Run cursor-agent login, then retry.",
    );
  const reason =
    typeof error.code === "number"
      ? `Grok Build CLI exited with code ${String(error.code)} while listing models.`
      : "Intent could not complete the Grok Build CLI model lookup.";
  return new CursorModelLookupError(
    reason,
    "Run cursor-agent models for details, then retry, or use your Grok Build setting.",
  );
}

export async function cursorOptions(
  signal: AbortSignal,
): Promise<LaunchHostOptions> {
  const run = await execCursor(["models"], undefined, signal);
  if (run.error !== null) throw commandFailure(run.error, run.stderr, signal);
  const listed = listedCursorModels(run.stdout);
  if (listed.length === 0)
    throw new CursorModelLookupError(
      "Grok Build CLI returned no recognizable models.",
    );
  return { models: projectCursorModels(listed) };
}
