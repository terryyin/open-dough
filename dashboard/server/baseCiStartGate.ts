// The base CI start gate: what a new execution start answers about its origin
// target's CI (`./baseCiJudgment.ts`) before the launch is accepted
// (`./launchPreAcceptance.ts`). A pass starts without asking; every other
// state is answered for the developer to confirm, unless the request already
// confirms that same revision and state. Kept starts and other workflows are
// not asked about the base. The base is judged at the head a fresh shared
// check of published Git verified (`./verifiedBranchHistory.ts`), so a
// reused, failed or unrecorded check answers unread, never a pass.

import type { AgentLaunchRequest } from "../src/agentLaunch.ts";
import type { AutomaticStartOutcome } from "../src/automaticStart.ts";
import type {
  BaseCiConfirmation,
  BaseCiFound,
} from "../src/baseCiConfirmation.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { type BaseCiJudgment, judgeBranchCi } from "./baseCiJudgment.ts";
import type { LocalFolder } from "./localFolder.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import type { keptStart } from "./startStore.ts";
import {
  pinnedBranchHistory,
  verifiedBranchHistory,
} from "./verifiedBranchHistory.ts";

// The launch's judgment of its origin target, at a freshly verified head.
export function judgeLaunchBase(
  source: PublishedSource,
  folder: LocalFolder,
  { pinned, trunks }: Pick<ProjectRefresh, "pinned" | "trunks">,
): Promise<BaseCiJudgment> {
  return judgeBranchCi(
    source,
    folder,
    source.ref,
    undefined,
    verifiedBranchHistory(source, source.ref, pinned, trunks, true),
  );
}

// The pre-acceptance answer for a non-pass judgment.
function baseCiFound(
  branch: string,
  judgment: Exclude<BaseCiJudgment, { state: "pass" }>,
): BaseCiFound {
  return {
    kind: "base-ci",
    branch,
    revision: judgment.revision,
    subject: judgment.subject,
    state: judgment.state,
    laterWithoutResult: judgment.laterWithoutResult,
    ...(judgment.completedAncestor === undefined
      ? {}
      : { completedAncestor: judgment.completedAncestor }),
    ...(judgment.reason === undefined ? {} : { reason: judgment.reason }),
    ...(judgment.runUrl === undefined ? {} : { runUrl: judgment.runUrl }),
  };
}

export async function baseCiStartAnswer(
  source: PublishedSource,
  request: AgentLaunchRequest,
  folder: LocalFolder,
  readKeptStart: typeof keptStart,
  refresh: Pick<ProjectRefresh, "pinned" | "trunks">,
): Promise<BaseCiFound | undefined> {
  if (request.workflow !== "execution") return undefined;
  if (
    (await readKeptStart(source.id, request.identity, request.workflow)) !==
    undefined
  )
    return undefined;
  const judgment = await judgeLaunchBase(source, folder, refresh);
  return confirmationNeeded(source.ref, judgment, request.baseCi);
}

// Cloud admission already checked origin for the story. Judge CI along
// that same head, including the normal nearest-result and confirmation rules.
export async function cloudBaseCiStartAnswer(
  source: PublishedSource,
  folder: LocalFolder,
  head: string,
  confirmed: BaseCiConfirmation | undefined,
): Promise<BaseCiFound | undefined> {
  const judgment = await judgeBranchCi(
    source,
    folder,
    source.ref,
    undefined,
    pinnedBranchHistory(source, source.ref, head),
  );
  return confirmationNeeded(source.ref, judgment, confirmed);
}

function confirmationNeeded(
  branch: string,
  judgment: BaseCiJudgment,
  confirmed: BaseCiConfirmation | undefined,
) {
  if (judgment.state === "pass") return undefined;
  if (
    confirmed !== undefined &&
    confirmed.revision === judgment.revision &&
    confirmed.state === judgment.state
  )
    return undefined;
  return baseCiFound(branch, judgment);
}

// The automatic start's base CI decision: it holds when the published head
// could not be verified, on a failed finished build, or on a running build
// whose nearest completed ancestor failed, and otherwise proceeds, confirming
// the non-pass judgment the manual gate above would ask about.
export type AutomaticBaseCiDecision =
  | Extract<AutomaticStartOutcome, { state: "held" }>
  | { readonly state: "proceed"; readonly baseCi?: BaseCiConfirmation };

// The finished build a judgment rests on when that build failed.
function failedBuild(judgment: BaseCiJudgment) {
  if (judgment.state === "failed") return judgment;
  if (judgment.state !== "running") return undefined;
  const ancestor = judgment.completedAncestor;
  return ancestor?.state === "failed" ? ancestor : undefined;
}

export function automaticBaseCiDecision(
  judgment: BaseCiJudgment,
): AutomaticBaseCiDecision {
  if (judgment.state === "pass") return { state: "proceed" };
  if (judgment.unverified === true)
    return {
      state: "held",
      reason: "published head unverified",
      detail: judgment.reason ?? "",
    };
  const failed = failedBuild(judgment);
  if (failed !== undefined)
    return {
      state: "held",
      reason: "trunk build failed",
      detail:
        failed.runUrl === undefined
          ? failed.revision
          : `${failed.revision} ${failed.runUrl}`,
    };
  return {
    state: "proceed",
    baseCi: { revision: judgment.revision, state: judgment.state },
  };
}
