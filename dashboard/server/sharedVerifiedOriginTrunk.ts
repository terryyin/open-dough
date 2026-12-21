// One verified origin-trunk check, shared by concurrent opens of the same
// project, origin URL and Git credential. A single SharedObservation waits
// out a different key before starting it, so each key keeps its own
// observation and a second project can proceed while another transfer is
// held. The check uses the first demand's pinned texts and its own bound: a
// waiter's signal ends only that wait. With a recorded confirmation, a
// transfer still running at the Board's read deadline is ended so the next
// demand starts a new check; with none, the cold transfer runs while Git
// reports progress and ends after the never-synced inactivity window. A
// fresh demand is answered only by a check begun after it asked. A demand
// that requires exact branches is answered only by a check that covered them;
// it waits for the next check, which advertises every waiting demand's
// required branches with the Board's watched ones. A required branch that
// check cannot confirm fails only the demands that required it. Closing
// ends every running check as its deadline would and settles once their Git
// transport has closed; a check started after close ends at once.

import type { PublishedSource } from "../src/publishedSource.ts";
import { readWaitLimitMs } from "../src/authenticatedReadRules.ts";
import { GhFailure } from "./ghFailure.ts";
import { githubGitCredentials, githubGitOrigin } from "./githubGitTransport.ts";
import type { PinnedTexts } from "./pinnedTexts.ts";
import { checkReuseMs } from "../src/revisionCheckSchedule.ts";
import { SharedObservation, type Demanded } from "./sharedObservation.ts";
import {
  confirmOriginTrunk,
  type ConfirmedOriginTrunk,
} from "./originTrunkConfirmation.ts";
import { projectOnBoard } from "./verifiedOriginTrunk.ts";
import { boardConfirmation } from "./boardConfirmation.ts";
import { whileGitProgresses } from "./gitFetchProgress.ts";
import { reviewRepositoryPath, reviewSyncBounds } from "./reviewRepository.ts";

// Zero lets boundary cases require every demand to observe origin.
function revisionCheckReuseMs(): number {
  const raw = process.env["DOUGH_REVISION_CHECK_REUSE_MS"];
  if (raw !== undefined && raw !== "") {
    const ms = Number(raw);
    if (Number.isFinite(ms) && ms >= 0) return ms;
  }
  return checkReuseMs;
}

type OriginTrunkKey = readonly [string, string, typeof githubGitCredentials];

const originTrunkKey = (source: PublishedSource): OriginTrunkKey => [
  source.id,
  githubGitOrigin(source.repository),
  githubGitCredentials,
];

const observationKey = (key: OriginTrunkKey) => JSON.stringify(key);

// A check's outcome and when it started, by this server's clock: a demand
// that joined a running check answers that start, not its own arrival.
export type AskedOriginTrunk = {
  readonly askedAt: string;
  readonly trunk: ConfirmedOriginTrunk;
};

export type SharedVerifiedOriginTrunkOptions = {
  // How long a settled check serves a later demand. Defaults to the revision
  // check window, including a test's `DOUGH_REVISION_CHECK_REUSE_MS`.
  readonly reuseMs?: () => number;
  // Ends one check's Git calls when it aborts. Defaults to the Board's read
  // wait limit from the check's start.
  readonly deadline?: () => AbortSignal;
  // How long a cold check may go without Git progress. Defaults to the
  // never-synced Review window.
  readonly inactivityMs?: number;
};

export type OriginTrunkDemand = {
  readonly waitMs?: number;
  // Answered only by a check begun after this demand.
  readonly fresh?: boolean;
  // Exact branches the answering check must have covered.
  readonly required?: readonly string[];
};

// A branch a verified check covered, watched or required: its head, or
// `null` for a confirmed absence; undefined when the check never covered it.
export function coveredHead(
  trunk: ConfirmedOriginTrunk,
  branch: string,
): string | null | undefined {
  if (trunk.kind !== "verified") return undefined;
  const covered = [...(trunk.branches ?? []), ...(trunk.required ?? [])].find(
    (entry) => entry.branch === branch,
  );
  return covered?.head;
}

// Whether a check's outcome answers a demand for `required` branches. A
// failure answers every demand, as a required branch the check could not
// confirm answers its own.
const covers =
  (required: readonly string[]) =>
  ({ trunk }: AskedOriginTrunk) =>
    trunk.kind !== "verified" ||
    required.every(
      (branch) =>
        coveredHead(trunk, branch) !== undefined ||
        trunk.unconfirmed?.includes(branch) === true,
    );

// One key's shared check and the required branches of the demands now
// waiting on it; each check starts with every one.
type KeyedCheck = {
  readonly observation: SharedObservation<AskedOriginTrunk, OriginTrunkKey>;
  readonly waiting: string[];
};

export class SharedVerifiedOriginTrunk {
  private readonly observations = new Map<string, KeyedCheck>();
  private readonly reuseMs: () => number;
  private readonly deadline: () => AbortSignal;
  private readonly inactivityMs: number;
  private readonly onVerified:
    ((source: PublishedSource, revision: string) => void) | undefined;
  private readonly closing = new AbortController();
  private readonly running = new Set<Promise<unknown>>();

  constructor({
    reuseMs = revisionCheckReuseMs,
    deadline = () => AbortSignal.timeout(readWaitLimitMs),
    inactivityMs = reviewSyncBounds.neverSyncedMs,
    onVerified,
  }: SharedVerifiedOriginTrunkOptions & {
    // Told each trunk revision a check verified, as that check answers.
    readonly onVerified?: (source: PublishedSource, revision: string) => void;
  } = {}) {
    this.reuseMs = reuseMs;
    this.deadline = deadline;
    this.inactivityMs = inactivityMs;
    this.onVerified = onVerified;
  }

  demand(
    source: PublishedSource,
    pinned: PinnedTexts,
    signal: AbortSignal,
    {
      waitMs = readWaitLimitMs,
      fresh = false,
      required = [],
    }: OriginTrunkDemand = {},
  ): Promise<Demanded<AskedOriginTrunk>> {
    const { observation, waiting } = this.observationFor(source, pinned);
    waiting.push(...required);
    return observation
      .demand(originTrunkKey(source), waitMs, signal, fresh, covers(required))
      .finally(() => {
        for (const branch of required)
          waiting.splice(waiting.indexOf(branch), 1);
      });
  }

  // Ends the running checks and waits until each has settled, so its Git
  // transport has closed; their waiters are answered with that failure.
  async close(): Promise<void> {
    this.closing.abort();
    await Promise.allSettled([...this.running]);
  }

  // The observation for this key, closed over the first demand's source and
  // pinned texts. A later demand with the same key joins it.
  private observationFor(source: PublishedSource, pinned: PinnedTexts) {
    const key = observationKey(originTrunkKey(source));
    const existing = this.observations.get(key);
    if (existing !== undefined) return existing;
    const waiting: string[] = [];
    const created: KeyedCheck = {
      observation: new SharedObservation(
        () => this.check(source, pinned, [...new Set(waiting)]),
        this.reuseMs,
      ),
      waiting,
    };
    this.observations.set(key, created);
    return created;
  }

  private check(
    source: PublishedSource,
    pinned: PinnedTexts,
    required: readonly string[],
  ): Promise<AskedOriginTrunk> {
    const checked = this.confirmed(source, pinned, required);
    this.running.add(checked);
    void checked.then(
      () => this.running.delete(checked),
      () => this.running.delete(checked),
    );
    return checked;
  }

  // The waiter's signal is not the check's. Aborting one waiter leaves the
  // Git check running for the others; only its bound or close ends it, as a
  // timed out read. A thrown GhFailure rejects the observation's waiters.
  private async confirmed(
    source: PublishedSource,
    pinned: PinnedTexts,
    required: readonly string[],
  ): Promise<AskedOriginTrunk> {
    const askedAt = new Date().toISOString();
    const cold =
      (await boardConfirmation(reviewRepositoryPath(source), source.ref)) ===
      undefined;
    let bound = this.closing.signal;
    try {
      const confirmed = cold
        ? await whileGitProgresses(
            this.closing.signal,
            this.inactivityMs,
            (signal, report) => {
              bound = signal;
              return confirmOriginTrunk(source, signal, required, report);
            },
          )
        : await confirmOriginTrunk(
            source,
            (bound = AbortSignal.any([this.deadline(), this.closing.signal])),
            required,
          );
      const trunk = projectOnBoard(source, pinned, confirmed);
      if (trunk.kind === "verified") this.onVerified?.(source, trunk.revision);
      return { askedAt, trunk };
    } catch (error) {
      if (bound.aborted) throw new GhFailure({ kind: "timed-out" });
      throw error;
    }
  }
}
