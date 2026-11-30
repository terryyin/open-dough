// The base CI start gate: what a new execution start answers about its origin
// target's CI (`./baseCiJudgment.ts`) before the launch is accepted
// (`./launchPreAcceptance.ts`). A pass starts without asking; every other
// state is answered for the developer to confirm, unless the request already
// confirms that same revision and state. Kept starts and other workflows are
// not asked about the base.

import type { AgentLaunchRequest } from "../src/agentLaunch.ts";
import type { BaseCiFound } from "../src/baseCiConfirmation.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { type BaseCiJudgment, judgeBranchCi } from "./baseCiJudgment.ts";
import type { LocalFolder } from "./localFolder.ts";
import type { keptStart } from "./startStore.ts";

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
): Promise<BaseCiFound | undefined> {
  if (request.workflow !== "execution") return undefined;
  if (
    (await readKeptStart(source.id, request.identity, request.workflow)) !==
    undefined
  )
    return undefined;
  const judgment = await judgeBranchCi(source, folder, source.ref);
  if (judgment.state === "pass") return undefined;
  const confirmed = request.baseCi;
  if (
    confirmed !== undefined &&
    confirmed.revision === judgment.revision &&
    confirmed.state === judgment.state
  )
    return undefined;
  return baseCiFound(source.ref, judgment);
}
