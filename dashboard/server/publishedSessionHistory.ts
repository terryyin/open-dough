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
import { isCurrentSessionRecord } from "../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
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

export async function readSessionHistory(
  { repository, backlogPath }: Project,
  { pin, continuation }: SessionHistoryRead,
  { signal, now, batch = defaultBatch, outputLimit }: SessionHistoryBounds,
): Promise<SessionHistoryAnswer> {
  const call = {
    cwd: repository,
    signal,
    maxBuffer: outputLimit ?? defaultGitOutputLimit,
  };
  const git = async (args: string[]) => (await runGit(args, call)).stdout;
  const directory = sessionRecordDirectoryOf({ backlogPath });
  const walk = (
    filter: "D" | "AD",
    from: string,
    limit: number,
    path: string,
  ) => git([...trunkWalk(filter), `-n${limit}`, from, "--", path]);
  // The newest event at the pin that added or removed `path`.
  const lastChange = async (path: string) =>
    trunkEvents(await walk("AD", pin, 1, path))[0]?.event;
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
        const record = publishedRecordFromText(
          backlogPath,
          path,
          await git(["show", `${event}^1:${path}`]),
        );
        if (
          record === undefined ||
          sessions.has(record.sessionId) ||
          isCurrentSessionRecord(record, now) ||
          (await lastChange(path)) !== event
        )
          continue;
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
