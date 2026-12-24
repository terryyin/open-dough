// GraphBuild coverage beside Codex and Claude: a worker that ran without
// recorded usage is missing-worker-evidence; a launch with no usage.json is
// a missing usage record, not a worker gap invented from that absence.
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  nativeUsageFileName,
  nativeUsageFiles,
  nativeUsageLines,
  objectOf,
  stringOf,
} from "./nativeUsageFiles.ts";
import { cursorWorkerTurn, knownCursorSessions } from "./cursorUsage.ts";
import type { UsageGap, UsageObservation, UsageTask } from "./usageRecords.ts";

type SessionWorkers = {
  readonly ids: Set<string>;
  spawned: boolean;
};

function sessionDirOf(file: string): { sessionId: string; workerId?: string } {
  const parts = file.split(path.sep);
  const sub = parts.lastIndexOf("subagents");
  if (sub > 0) {
    const worker = parts[sub + 1];
    return {
      sessionId: parts[sub - 1] ?? "",
      ...(worker === undefined
        ? {}
        : { workerId: worker.replace(/\.jsonl(?:\.zst)?$/, "") }),
    };
  }
  return { sessionId: nativeUsageFileName(file) };
}

function spawnedWorker(row: Record<string, unknown>): boolean {
  const content = objectOf(row["message"])["content"];
  if (!Array.isArray(content)) return false;
  return content.some((part) => {
    const tool = objectOf(part);
    if (tool["type"] !== "tool_use") return false;
    if (tool["name"] === "Task") return true;
    if (tool["name"] !== "CallDynamicTool") return false;
    return stringOf(objectOf(tool["input"])["toolName"]) === "Task";
  });
}

async function usageRecordExists(
  roots: readonly string[],
  sessionId: string,
): Promise<boolean> {
  for (const root of roots) {
    try {
      await readFile(path.join(root, sessionId, "usage.json"));
      return true;
    } catch {
      continue;
    }
  }
  return false;
}

async function transcriptWorkers(
  roots: readonly string[],
  sessions: ReadonlySet<string>,
): Promise<Map<string, SessionWorkers>> {
  const found = new Map<string, SessionWorkers>();
  const of = (sessionId: string) => {
    const current = found.get(sessionId) ?? {
      ids: new Set<string>(),
      spawned: false,
    };
    found.set(sessionId, current);
    return current;
  };
  for (const root of roots) {
    const gaps: UsageGap[] = [];
    for await (const file of nativeUsageFiles(root, gaps)) {
      const { sessionId, workerId } = sessionDirOf(file);
      if (!sessions.has(sessionId)) continue;
      if (workerId !== undefined) {
        of(sessionId).ids.add(workerId);
        continue;
      }
      if (path.basename(path.dirname(file)) !== sessionId) continue;
      for await (const { row } of nativeUsageLines(file, gaps, "cursor"))
        if (spawnedWorker(row)) of(sessionId).spawned = true;
    }
  }
  return found;
}

function recordedWorkers(
  observations: Map<string, UsageObservation>,
  sessionId: string,
): { parent: boolean; workers: Set<string> } {
  const workers = new Set<string>();
  let parent = false;
  for (const observation of observations.values()) {
    if (observation.host !== "cursor" || observation.sessionId !== sessionId)
      continue;
    const turnId = observation.turnId ?? observation.responseId;
    if (cursorWorkerTurn(turnId)) {
      const workerId = turnId.split(":")[1];
      if (workerId) workers.add(workerId);
    } else parent = true;
  }
  return { parent, workers };
}

export async function cursorUsageCoverage(
  transcriptRoots: readonly string[],
  sessionRoots: readonly string[],
  tasks: readonly UsageTask[],
  observations: Map<string, UsageObservation>,
): Promise<UsageGap[]> {
  const sessions = knownCursorSessions(tasks);
  const evidence = await transcriptWorkers(transcriptRoots, sessions);
  const gaps: UsageGap[] = [];
  for (const sessionId of sessions) {
    if (!(await usageRecordExists(sessionRoots, sessionId))) {
      gaps.push({
        code: "no-response-usage-evidence",
        host: "cursor",
        sessionId,
      });
      continue;
    }
    const recorded = recordedWorkers(observations, sessionId);
    if (!recorded.parent && recorded.workers.size === 0) continue;
    const workers = evidence.get(sessionId);
    const missingId = [...(workers?.ids ?? [])].some(
      (id) => !recorded.workers.has(id),
    );
    const spawnedWithoutUsage =
      workers?.spawned === true && recorded.workers.size === 0;
    if (missingId || spawnedWithoutUsage)
      gaps.push({
        code: "missing-worker-evidence",
        host: "cursor",
        sessionId,
      });
  }
  return gaps;
}
