// The project's session history: session records trunk pruned after expiry,
// recovered from the first-parent history of a confirmed trunk pin in the
// project's Review repository. Each removal under the backlog's sessions
// directory is read at its first parent through the one record validator,
// which also checks the UUID against its canonical path. A record is
// recovered only when its close is past the current window and the removal
// is its path's last addition or removal at the pin: the pin no longer holds
// it, and one UUID answers once across pages. Removal events are walked newest first, a bounded batch
// at a time; the continuation names the last walked event, an ancestor of
// the pin, so a later page stays on the same pin and may hold no visible
// record.
import {
  isCurrentSessionRecord,
  sessionRecordPathBeside,
} from "../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import type { PublishedSessionRecord } from "../src/publishedSessionRecord.ts";
import { defaultGitOutputLimit, gitProblem, runGit } from "./gitRunner.ts";
import { publishedRecordFromText } from "./publishedSessionRecordText.ts";
import { sessionRecordDirectoryOf } from "./recordsBesideBacklog.ts";

export type SessionHistoryRead = {
  // The confirmed trunk commit every page of one history reads.
  readonly pin: string;
  // The continuation an earlier page answered; absent for the first page.
  readonly continuation?: string;
};

export type SessionHistoryAnswer =
  | {
      readonly kind: "answered";
      readonly pin: string;
      readonly sessions: readonly PublishedSessionRecord[];
      readonly continuation?: string;
    }
  | { readonly kind: "unavailable"; readonly reason: string };

export type SessionHistoryBounds = {
  readonly signal: AbortSignal;
  readonly now: Date;
  // Removal events one page walks.
  readonly batch?: number;
  // Bytes each Git read may answer.
  readonly outputLimit?: number;
};

type Project = { readonly repository: string; readonly backlogPath: string };

const defaultBatch = 20;

// Trunk's events of the `filter` kinds newest first, merges against their
// first parent.
const trunkWalk = (filter: "D" | "AD") => [
  "log",
  "--first-parent",
  "--diff-merges=first-parent",
  "--no-renames",
  `--diff-filter=${filter}`,
  "--format=%x00%H",
  "--name-only",
];

// The walked events: each event commit with the session paths it changed,
// newest first.
function trunkEvents(output: string): { event: string; paths: string[] }[] {
  return output
    .split("\0")
    .slice(1)
    .map((entry) => {
      const [event = "", ...paths] = entry.split("\n").filter(Boolean);
      return { event, paths };
    });
}

// Git reads of one session history at `pin`, and its one recovery rule: the
// record `path` held before `event` removed it, when the record is past the
// current window and `event` is the path's newest first-parent addition or
// removal at the pin. Undefined otherwise.
function sessionHistoryAt(
  { repository, backlogPath }: Project,
  pin: string,
  { signal, now, outputLimit }: SessionHistoryBounds,
) {
  const call = {
    cwd: repository,
    signal,
    maxBuffer: outputLimit ?? defaultGitOutputLimit,
  };
  const git = async (args: string[]) => (await runGit(args, call)).stdout;
  const walk = (
    filter: "D" | "AD",
    from: string,
    limit: number,
    path: string,
  ) => git([...trunkWalk(filter), `-n${limit}`, from, "--", path]);
  const recovered = async (event: string, path: string) => {
    const record = publishedRecordFromText(
      backlogPath,
      path,
      await git(["show", `${event}^1:${path}`]),
    );
    if (record === undefined || isCurrentSessionRecord(record, now))
      return undefined;
    const [last] = trunkEvents(await walk("AD", pin, 1, path));
    return last?.event === event ? record : undefined;
  };
  return { git, walk, recovered };
}

export async function readSessionHistory(
  project: Project,
  { pin, continuation }: SessionHistoryRead,
  bounds: SessionHistoryBounds,
): Promise<SessionHistoryAnswer> {
  const { signal, batch = defaultBatch } = bounds;
  const { git, walk, recovered } = sessionHistoryAt(project, pin, bounds);
  const directory = sessionRecordDirectoryOf(project);
  try {
    await git(["cat-file", "-e", `${pin}^{commit}`]);
    if (continuation !== undefined)
      await git(["merge-base", "--is-ancestor", continuation, pin]);
    const events = trunkEvents(
      await walk(
        "D",
        continuation === undefined ? pin : `${continuation}^1`,
        batch,
        `${directory}/`,
      ),
    );
    const sessions = new Map<string, PublishedSessionRecord>();
    for (const { event, paths } of events)
      for (const path of paths) {
        const record = await recovered(event, path);
        if (record !== undefined && !sessions.has(record.sessionId))
          sessions.set(record.sessionId, record);
      }
    const last = events.length < batch ? undefined : events.at(-1)?.event;
    return {
      kind: "answered",
      pin,
      sessions: [...sessions.values()],
      ...(last === undefined ? {} : { continuation: last }),
    };
  } catch (error) {
    if (signal.aborted) throw error;
    return { kind: "unavailable", reason: gitProblem(error) };
  }
}

// The record one UUID's history answers at `pin`: its canonical path's newest
// first-parent removal, under the history's one recovery rule. Undefined when
// the history recovers no record for the UUID.
export async function recoveredSessionRecord(
  project: Project,
  pin: string,
  sessionId: string,
  bounds: Pick<SessionHistoryBounds, "signal" | "now">,
): Promise<PublishedSessionRecord | undefined> {
  const { git, walk, recovered } = sessionHistoryAt(project, pin, bounds);
  const path = sessionRecordPathBeside(project.backlogPath, sessionId);
  await git(["cat-file", "-e", `${pin}^{commit}`]);
  const [removal] = trunkEvents(await walk("D", pin, 1, path));
  return removal === undefined ? undefined : recovered(removal.event, path);
}
