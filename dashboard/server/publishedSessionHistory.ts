import {
  isCurrentSessionRecord,
  sessionRecordPathBeside,
} from "../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import type { PublishedSessionRecord } from "../src/publishedSessionRecord.ts";
import { defaultGitOutputLimit, runGit, type GitCall } from "./gitRunner.ts";
import { publishedRecordFromText } from "./publishedSessionRecordText.ts";
import { sessionRecordDirectoryOf } from "./recordsBesideBacklog.ts";

type Project = { readonly repository: string; readonly backlogPath: string };

const trunkLog = [
  "log",
  "--first-parent",
  "--diff-merges=first-parent",
  "--no-renames",
];

const historyCall = (cwd: string, signal: AbortSignal): GitCall => ({
  cwd,
  signal,
  maxBuffer: defaultGitOutputLimit,
});

// The newest addition or removal decides whether the path is still absent
// at the pin. Using that same removal for every page also excludes duplicates.
async function latestRemoval(pin: string, path: string, call: GitCall) {
  const { stdout } = await runGit(
    [
      ...trunkLog,
      "-1",
      "--diff-filter=AD",
      "--format=%H",
      "--name-status",
      "-z",
      `${pin}^{commit}`,
      "--",
      path,
    ],
    call,
  );
  const [event, status, changedPath] = stdout.split("\0", 3);
  return status?.trim() === "D" && changedPath === path ? event : undefined;
}

async function expiredRecord(
  backlogPath: string,
  event: string,
  path: string,
  now: Date,
  call: GitCall,
) {
  const { stdout } = await runGit(["show", `${event}^1:${path}`], call);
  const record = publishedRecordFromText(backlogPath, path, stdout);
  return record === undefined || isCurrentSessionRecord(record, now)
    ? undefined
    : record;
}

export async function readSessionHistory(
  project: Project,
  { revision, after }: { readonly revision: string; readonly after?: string },
  {
    signal,
    now,
    batch = 20,
  }: {
    readonly signal: AbortSignal;
    readonly now: Date;
    readonly batch?: number;
  },
) {
  const call = historyCall(project.repository, signal);
  const { stdout: resolved } = await runGit(
    ["rev-parse", "--verify", `${revision}^{commit}`],
    call,
  );
  const pin = resolved.trim();
  if (after !== undefined)
    await runGit(["merge-base", "--is-ancestor", after, pin], call);

  const { stdout } = await runGit(
    [
      ...trunkLog,
      `-n${batch}`,
      "--diff-filter=D",
      "--format=%x00%H",
      "--name-only",
      after === undefined ? pin : `${after}^1`,
      "--",
      `${sessionRecordDirectoryOf(project)}/`,
    ],
    call,
  );
  const events = stdout.split("\0").slice(1);
  const sessions: PublishedSessionRecord[] = [];
  let last: string | undefined;
  for (const entry of events) {
    const [event = "", ...paths] = entry.split("\n").filter(Boolean);
    last = event;
    for (const path of paths) {
      const record = await expiredRecord(
        project.backlogPath,
        event,
        path,
        now,
        call,
      );
      if (
        record !== undefined &&
        (await latestRemoval(pin, path, call)) === event
      )
        sessions.push(record);
    }
  }
  return {
    pin,
    sessions,
    ...(events.length === batch && last !== undefined
      ? { continuation: last }
      : {}),
  };
}

export async function recoveredSessionRecord(
  project: Project,
  pin: string,
  sessionId: string,
  { signal, now }: { readonly signal: AbortSignal; readonly now: Date },
): Promise<PublishedSessionRecord | undefined> {
  const path = sessionRecordPathBeside(project.backlogPath, sessionId);
  const call = historyCall(project.repository, signal);
  const event = await latestRemoval(pin, path, call);
  return event === undefined
    ? undefined
    : expiredRecord(project.backlogPath, event, path, now, call);
}
