// Recover dashboard GraphBuild tasks from parent transcripts. Usage counters
// stay with the later session-usage reader; this walk keeps only task facts.
import path from "node:path";
import { nativeAssignmentContent } from "./nativeAssignmentContent.ts";
import { nativeTaskDirective } from "./nativeTaskDirective.ts";
import type { NativeTaskSink } from "./nativeTaskFacts.ts";
import {
  nativeUsageFileName,
  nativeUsageFiles,
  nativeUsageLines,
  objectOf,
} from "./nativeUsageFiles.ts";
import type { UsageGap } from "./usageRecords.ts";

const months: Record<string, number> = {
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  May: 4,
  Jun: 5,
  Jul: 6,
  Aug: 7,
  Sep: 8,
  Oct: 9,
  Nov: 10,
  Dec: 11,
};

function cursorTimestamp(text: string): string | undefined {
  const raw = /<timestamp>([^<]+)<\/timestamp>/i.exec(text)?.[1]?.trim();
  if (!raw) return undefined;
  const match =
    /^[A-Za-z]+, ([A-Za-z]{3}) (\d{1,2}), (\d{4}), (\d{1,2}):(\d{2}) (AM|PM) \(UTC([+-]\d+)\)$/.exec(
      raw,
    );
  if (!match) return undefined;
  const month = months[match[1] ?? ""];
  if (month === undefined) return undefined;
  let hour = Number(match[4]);
  const minute = Number(match[5]);
  if (match[6] === "PM" && hour < 12) hour += 12;
  if (match[6] === "AM" && hour === 12) hour = 0;
  const offsetHours = Number(match[7]);
  const utc = Date.UTC(
    Number(match[3]),
    month,
    Number(match[2]),
    hour - offsetHours,
    minute,
  );
  return Number.isFinite(utc) ? new Date(utc).toISOString() : undefined;
}

function cursorWorkspace(text: string): string | undefined {
  return /^- workspace: (.+)$/m.exec(text)?.[1]?.trim();
}

function parentTranscript(file: string): boolean {
  const parts = file.split(path.sep);
  if (parts.includes("subagents") || parts.includes("compaction")) return false;
  const session = nativeUsageFileName(file);
  return path.basename(path.dirname(file)) === session;
}

export async function* cursorTranscriptFiles(
  root: string,
  gaps: UsageGap[],
): AsyncGenerator<string> {
  for await (const file of nativeUsageFiles(root, gaps))
    if (parentTranscript(file)) yield file;
}

export async function readCursorTranscriptTasks(
  file: string,
  gaps: UsageGap[],
  sink: NativeTaskSink,
): Promise<void> {
  const sessionId = nativeUsageFileName(file);
  let first = true;
  for await (const { row, line } of nativeUsageLines(file, gaps, "cursor")) {
    if (row["role"] !== "user") continue;
    const content = objectOf(row["message"])["content"];
    const text = nativeAssignmentContent(content).text;
    if (!text) continue;
    const source = { kind: "native" as const, file, line };
    const fact = nativeTaskDirective(
      content,
      {
        host: "cursor",
        sessionId,
        turnId: String(line),
        source,
        cwd: cursorWorkspace(text),
        at: cursorTimestamp(text),
      },
      first,
    );
    first = false;
    if (fact) sink(fact);
  }
}
