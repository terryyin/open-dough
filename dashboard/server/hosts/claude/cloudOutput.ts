// What `claude --cloud` showed in its terminal, read from the raw output so
// far: its questions and answers are drawn with cursor moves, not plain lines.
import { claudeCloudAddress } from "../../../src/hostSession.ts";

/* eslint-disable no-control-regex -- Terminal output is told apart by its control characters. */
const osc = /\u001b\][^\u0007\u001b]*(?:\u0007|\u001b\\)/g;
const rowMove = /\u001b\[[0-?]*[ABEFHdf]/g;
const columnMove = /\u001b\[[0-?]*[CG]/g;
const otherSequence = /\u001b\[[0-?]*[ -/]*[@-~]/g;
const otherEscape = /\u001b(?:[()*+][0-9A-Za-z]|[^[\]])/g;
// An escape whose end has not arrived yet.
const unfinishedEscape = /\u001b[^\n]*$/;
/* eslint-enable no-control-regex */

// The shown lines, in the order drawn: a move to another row starts a line,
// and one along a row leaves a space.
export function shownLines(output: string): string[] {
  return output
    .replace(osc, "")
    .replace(rowMove, "\n")
    .replace(columnMove, " ")
    .replace(otherSequence, "")
    .replace(otherEscape, "")
    .replace(unfinishedEscape, "")
    .split(/[\r\n]+/)
    .map((line) =>
      line
        .replace(/\p{Cc}/gu, "")
        .replace(/ +/g, " ")
        .trim(),
    )
    .filter((line) => line !== "");
}

export function asksForTrust(lines: readonly string[]): boolean {
  return (
    lines.includes("Trust this folder?") &&
    lines.some((line) => line.endsWith("Yes, I trust this folder"))
  );
}

// What the client says it created: nothing yet, or a session with the address
// it printed, if that is one this dashboard can accept. `ended` says no more
// output follows; before that an address counts only once the next line shows
// it is whole.
export function createdSession(
  lines: readonly string[],
  ended: boolean,
): { readonly address: ReturnType<typeof claudeCloudAddress> } | undefined {
  const created = lines.findIndex((line) =>
    line.startsWith("Created cloud session:"),
  );
  if (created === -1) return undefined;
  const after = lines.slice(created + 1);
  const view = after.findIndex((line) => line.startsWith("View:"));
  const resume = after.findIndex((line) => line.startsWith("Resume with:"));
  if (view === -1 || (resume === -1 && !ended)) return { address: undefined };
  // A narrow terminal breaks the address over lines.
  const printed = after
    .slice(view, resume === -1 ? undefined : resume)
    .join("")
    .replace(/^View:/, "")
    .replace(/\s/g, "");
  return { address: claudeCloudAddress(printed) };
}
