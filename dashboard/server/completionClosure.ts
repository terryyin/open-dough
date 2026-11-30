// Completion closes tracked execution only after its published story leaves
// Taken: completed when it left the backlog, returned when it went back to
// the queue. The launch only reads that membership; it never moves the story.
import type { LaunchRecord } from "../src/launchRecord.ts";
import { storyOf } from "../src/launchWorkflow.ts";
import {
  completedWithoutAttention,
  type CompletionReport,
} from "../src/completionReport.ts";
import {
  parseBacklog,
  takenHeading,
} from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-document.mjs";
import { configuredProject } from "./projectConfiguration.ts";
import { runGit, defaultGitOutputLimit } from "./gitRunner.ts";

// How a report closes its session: completed, returned to the queue, or open.
// Tracked execution reads it from published evidence, where Taken, or missing
// or unreadable evidence, stays open.
export type PublishedClosure = "completed" | "returned" | "open";

// Claimed tracked execution needs published closure; other launches do not.
function claimedTrackedExecution(
  record: Pick<LaunchRecord, "request" | "start">,
): boolean {
  return (
    record.request.workflow === "execution" &&
    record.start !== undefined &&
    !("tracking" in record.start)
  );
}

// A published backlog entry: its identity, title and the list holding it.
export type PublishedEntry = {
  readonly identity: string;
  readonly title: string;
  readonly list: string;
};

// The published backlog at the record's retained landing target, read once
// that target contains the landing; undefined when it is missing or
// unreadable. Directory absence is never this evidence.
export async function publishedBacklog(
  record: Pick<LaunchRecord, "request" | "landing">,
): Promise<readonly PublishedEntry[] | undefined> {
  const source = configuredProject(record.request.source);
  const landing = record.landing;
  if (source === undefined || landing === undefined) return undefined;
  try {
    const git = async (...args: string[]) =>
      (
        await runGit(args, {
          cwd: landing.repository,
          maxBuffer: defaultGitOutputLimit,
        })
      ).stdout.trim();
    // The first landing is fixed; wrap-up may publish later on the same target.
    const target = `refs/remotes/${landing.remote}/${landing.target.slice("refs/heads/".length)}`;
    const revision = await git("rev-parse", "--verify", `${target}^{commit}`);
    await git("merge-base", "--is-ancestor", landing.revision, revision);
    return parseBacklog(await git("show", `${revision}:${source.backlogPath}`))
      .entries;
  } catch {
    return undefined;
  }
}

// Tracked-execution published closure: the story's membership in the
// published backlog containing the retained landing.
async function trackedExecutionClosure(
  record: Pick<LaunchRecord, "request" | "start" | "landing">,
): Promise<PublishedClosure> {
  if (!claimedTrackedExecution(record)) return "open";
  const entries = await publishedBacklog(record);
  // Missing or unreadable closure evidence keeps the continuation available.
  if (entries === undefined) return "open";
  const listed = entries.find(
    (entry) => entry.identity === record.start?.identity,
  );
  if (listed === undefined) return "completed";
  return listed.list === takenHeading ? "open" : "returned";
}

// Tracked-execution product-closure evidence: published completion only.
export async function trackedExecutionClosureReadable(
  record: Pick<LaunchRecord, "request" | "start" | "landing">,
): Promise<boolean> {
  return (await trackedExecutionClosure(record)) === "completed";
}

// Whether a report closes its session, and as which published outcome.
export async function completionClosure(
  record: Pick<LaunchRecord, "request" | "start" | "landing">,
  report: Pick<CompletionReport, "outcome" | "message">,
): Promise<PublishedClosure> {
  if (
    !completedWithoutAttention(report) ||
    storyOf(record.request) === undefined
  )
    return "open";
  if (!claimedTrackedExecution(record)) return "completed";
  return trackedExecutionClosure(record);
}

// The returned outcome a report gives its record: that report's receipt when
// its story went back to the queue, so a newer report replaces an earlier one's.
export function returnedOutcome(
  closure: PublishedClosure,
  receipt: string | undefined,
): string | undefined {
  return closure === "returned" ? receipt : undefined;
}
