// GraphBuild persists dashboard-launch usage at
// `<home>/.grok/agent-host/sessions/<sessionId>/usage.json`. Collection reads
// those turns, including workers whose `turnId` starts with `usage:`. Turns
// without `turnId` (CLI-shaped) are not a source. Input is inclusive of cache.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cursorCounters } from "./cursorUsageCounters.ts";
import { objectOf, stringOf, timestampOf } from "./nativeUsageFiles.ts";
import { usageAssociationFromNamedTasks } from "./usageTaskAssignment.ts";
import {
  collectResponses,
  reconcileObservation,
} from "./usageReconciliation.ts";
import {
  responseKey,
  type UsageAssociation,
  type UsageGap,
  type UsageObservation,
  type UsageSettings,
  type UsageSource,
  type UsageTask,
} from "./usageRecords.ts";

async function sessionEffort(
  sessionDir: string,
): Promise<{ effort?: string; source?: UsageSource }> {
  const file = path.join(sessionDir, "grok-session-effort");
  try {
    const lines = (await readFile(file, "utf8"))
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    const effort = lines[1];
    return effort ? { effort, source: { kind: "native", file } } : {};
  } catch {
    return {};
  }
}

// Known GraphBuild sessions are the cursor tasks already in the usage catalog.
export function knownCursorSessions(tasks: readonly UsageTask[]): Set<string> {
  return new Set(
    tasks
      .filter((task) => task.host === "cursor")
      .map((task) => task.sessionId),
  );
}

// GraphBuild records a worker turn on the parent session with turnId `usage:…`.
export function cursorWorkerTurn(turnId: string): boolean {
  return turnId.startsWith("usage:");
}

async function* cursorUsageTurns(
  file: string,
  sessionId: string,
  since: number,
  gaps: UsageGap[],
  effort: { effort?: string; source?: UsageSource },
): AsyncGenerator<UsageObservation> {
  let document: unknown;
  try {
    document = JSON.parse(await readFile(file, "utf8"));
  } catch {
    gaps.push({
      code: "native-source-unavailable",
      host: "cursor",
      sessionId,
      source: { kind: "native", file },
    });
    return;
  }
  const root = objectOf(document);
  const recorded = stringOf(root["sessionId"]) ?? sessionId;
  if (recorded !== sessionId) return;
  const turns = root["turns"];
  if (!Array.isArray(turns)) return;
  for (const [index, raw] of turns.entries()) {
    const turn = objectOf(raw);
    const turnId = stringOf(turn["turnId"]);
    if (!turnId) continue;
    const at = timestampOf(turn["endedAt"]);
    if (!at) {
      gaps.push({
        code: "unsupported-response-identity",
        host: "cursor",
        sessionId,
        source: { kind: "native", file, line: index + 1 },
      });
      continue;
    }
    if (Date.parse(at) < since) continue;
    const settings: UsageSettings = {};
    const model = stringOf(turn["primaryModelId"]);
    if (model) settings.model = model;
    if (effort.effort) settings.effort = effort.effort;
    const { reported, tokens, gaps: counterGaps } = cursorCounters(turn);
    const source = { kind: "native" as const, file, line: index + 1 };
    const worker = cursorWorkerTurn(turnId);
    yield reconcileObservation(undefined, {
      id: responseKey("cursor", sessionId, turnId),
      host: "cursor",
      sessionId,
      responseId: turnId,
      ...(worker ? { parentSessionId: sessionId } : {}),
      at,
      scope: "response",
      settings,
      measurements: [
        {
          source,
          settings,
          ...(effort.source ? { settingsSource: effort.source } : {}),
          turnId,
          ...(worker ? { parentSessionId: sessionId } : {}),
          at,
          definition: "cursor-inclusive-input",
          reported,
          tokens,
        },
      ],
      tokens,
      coverage: "partial",
      gaps: counterGaps,
    });
  }
}

// Reads `usage.json` for known GraphBuild tasks under each sessions root.
export async function collectCursorSessionUsage(
  roots: readonly string[],
  tasks: readonly UsageTask[],
  since: number,
  gaps: UsageGap[],
  observations: Map<string, UsageObservation>,
): Promise<number> {
  const sessions = knownCursorSessions(tasks);
  let files = 0;
  for (const root of roots) {
    for (const sessionId of sessions) {
      const sessionDir = path.join(root, sessionId);
      const file = path.join(sessionDir, "usage.json");
      try {
        await readFile(file);
      } catch {
        continue;
      }
      files++;
      const effort = await sessionEffort(sessionDir);
      await collectResponses(
        cursorUsageTurns(file, sessionId, since, gaps, effort),
        observations,
      );
    }
  }
  return files;
}

export function cursorAssociation(
  observation: UsageObservation,
  tasks: UsageTask[],
): UsageAssociation {
  const named = tasks.filter(
    (task) =>
      task.host === "cursor" &&
      task.sessionId === observation.sessionId &&
      !task.gaps.includes("contradictory-project-evidence") &&
      !task.gaps.includes("contradictory-task-field:project"),
  );
  return usageAssociationFromNamedTasks(observation.id, named);
}
