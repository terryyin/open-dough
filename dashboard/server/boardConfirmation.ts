// The Board check's commit point: the revision origin last confirmed for a
// branch and when, recorded beside the Review repository's sync record. Git
// may hold a later candidate's objects and Board ref; only this record says
// what a reader answers. It is replaced durably and whole, so a failed write
// leaves the former confirmation readable.
import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { commitIdSchema } from "../src/launchLanding.ts";
import { replaceDurableJson } from "./durableJsonReplacement.ts";
import {
  processRevisionObservationTrace,
  traceDurableWrite,
} from "./revisionObservationTrace.ts";

export type ConfirmedBranch = {
  readonly branch: string;
  readonly head: string | null;
};

export type BoardConfirmation = {
  readonly revision: string;
  readonly confirmedAt: string;
  readonly branches?: readonly ConfirmedBranch[];
};

const recordSchema = z.object({
  ref: z.string(),
  revision: commitIdSchema,
  confirmedAt: z.string(),
  branches: z
    .array(z.object({ branch: z.string(), head: commitIdSchema.nullable() }))
    .optional(),
});

const recordPath = (repository: string) =>
  path.join(repository, "open-dough-board-confirmation.json");

// The confirmation recorded for `branch`, if any. A record of another
// branch, or one that cannot be read, confirms nothing.
export async function boardConfirmation(
  repository: string,
  branch: string,
): Promise<BoardConfirmation | undefined> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await readFile(recordPath(repository), "utf8"));
  } catch {
    return undefined;
  }
  const recorded = recordSchema.safeParse(parsed);
  if (!recorded.success || recorded.data.ref !== branch) return undefined;
  const { revision, confirmedAt, branches } = recorded.data;
  return {
    revision,
    confirmedAt,
    ...(branches === undefined ? {} : { branches }),
  };
}

// Callers share one check per branch, so one temporary path is enough.
export async function recordBoardConfirmation(
  repository: string,
  branch: string,
  confirmation: BoardConfirmation,
): Promise<void> {
  const file = recordPath(repository);
  const temporary = `${file}.tmp`;
  try {
    await traceDurableWrite(
      processRevisionObservationTrace(),
      `board confirmation record ${confirmation.confirmedAt}`,
      (step) =>
        replaceDurableJson(
          temporary,
          file,
          JSON.stringify({ ref: branch, ...confirmation }),
          step,
        ),
    );
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => undefined);
    throw error;
  }
}

export type BoardRead = { readonly revision: string; readonly backlog: string };

// The commit point: a verified read is answered only once its confirmation is
// recorded. A failed record answers the former confirmation, marked
// unrecorded, or fails when there is none.
export async function committedBoardConfirmation(
  repository: string,
  branch: string,
  read: BoardRead,
  branches: readonly ConfirmedBranch[],
  former: BoardConfirmation | undefined,
  backlogAt: (revision: string) => Promise<string | undefined>,
) {
  const confirmedAt = new Date().toISOString();
  try {
    await recordBoardConfirmation(repository, branch, {
      revision: read.revision,
      confirmedAt,
      ...(branches.length === 0 ? {} : { branches }),
    });
  } catch (error) {
    const formerBacklog =
      former === undefined ? undefined : await backlogAt(former.revision);
    if (former === undefined || formerBacklog === undefined) throw error;
    return {
      ...snapshot(
        { revision: former.revision, backlog: formerBacklog },
        former.confirmedAt,
        former.branches,
      ),
      unrecorded: true as const,
    };
  }
  return snapshot(read, confirmedAt, branches);
}

function snapshot(
  { revision, backlog }: BoardRead,
  confirmedAt: string,
  branches?: readonly ConfirmedBranch[],
) {
  return {
    kind: "verified" as const,
    revision,
    backlog,
    confirmedAt,
    ...(branches === undefined || branches.length === 0 ? {} : { branches }),
  };
}
