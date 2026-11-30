// The automatic start of the next story a completed report names: evaluated
// once per reporting launch, it starts that story's execution through the
// same launch acceptance a manual start uses, with the reporting launch's
// recorded host, model, effort, options and policy, never its instruction.
// The answer is kept on the reporting attempt (`../src/automaticStart.ts`)
// and read back through `./keptAutomaticStart.ts`.
import type { AgentLaunches } from "./agentLaunches.ts";
import type { BaseCiJudgment } from "./baseCiNearest.ts";
import { automaticBaseCiDecision } from "./baseCiStartGate.ts";
import type { PublishedEntry } from "./completionClosure.ts";
import { replaceAttempts } from "./launchAttemptStore.ts";
import { leaveMachineJson } from "./machineJsonStore.ts";
import type {
  AutomaticStart,
  AutomaticStartOutcome,
} from "../src/automaticStart.ts";
import type { Acceptance, LaunchAttemptRecord } from "../src/launchOutcome.ts";
import type { StoryLaunchRequest } from "../src/launchRequest.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { queueHeading } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-document.mjs";

// What the evaluation reads beside the reporting attempt: the project the
// story is published in, launch acceptance, the base CI judgment and the
// published backlog, and whether automatic starts are on.
export type AutomaticStartInputs = {
  readonly enabled: boolean;
  readonly source: PublishedSource;
  readonly accept: AgentLaunches["accept"];
  readonly baseCi: () => Promise<BaseCiJudgment>;
  readonly backlog: () => Promise<readonly PublishedEntry[] | undefined>;
  readonly reportingOrigin?: string;
};

// Claims the attempt's evaluation under the attempt store's write lock: the
// attempt when its completion names a next story it has not yet evaluated.
async function claimEvaluation(
  id: string,
): Promise<LaunchAttemptRecord | undefined> {
  let claimed: LaunchAttemptRecord | undefined;
  await replaceAttempts((kept) => {
    const found = Object.values(kept)
      .flat()
      .find((entry) => entry.id === id);
    const nextStory = found?.completion?.nextStory;
    if (
      found === undefined ||
      nextStory === undefined ||
      found.automaticStart !== undefined
    )
      return leaveMachineJson;
    const evaluating: AutomaticStart = {
      nextStory,
      evaluatedAt: new Date().toISOString(),
    };
    claimed = { ...found, automaticStart: evaluating };
    return withEvaluation(kept, claimed);
  });
  return claimed;
}

function withEvaluation(
  kept: Record<string, LaunchAttemptRecord[]>,
  attempt: LaunchAttemptRecord,
): Record<string, LaunchAttemptRecord[]> {
  const source = attempt.request.source;
  return {
    ...kept,
    [source]: (kept[source] ?? []).map((entry) =>
      entry.id === attempt.id
        ? { ...entry, automaticStart: attempt.automaticStart }
        : entry,
    ),
  };
}

// The named story's execution request with the reporting launch's choices.
function executionRequest(
  reporting: LaunchAttemptRecord["request"],
  entry: PublishedEntry,
): StoryLaunchRequest {
  const { source, host, model, effort, options } = reporting;
  const policy = reporting.workflow === "ad-hoc" ? undefined : reporting.policy;
  return {
    source,
    identity: entry.identity,
    title: entry.title,
    workflow: "execution",
    host,
    ...(model !== undefined && { model }),
    ...(effort !== undefined && { effort }),
    ...(options !== undefined && { options: [...options] }),
    ...(policy !== undefined && { policy }),
  };
}

// Why an acceptance other than `accepted` started nothing, in its own words.
function notAccepted(
  acceptance: Exclude<Acceptance, { kind: "accepted" }>,
): AutomaticStartOutcome {
  switch (acceptance.kind) {
    case "existing-changes":
      return {
        state: "held",
        reason: "existing changes",
        detail: `The checkout has ${acceptance.count} uncommitted changes: ${acceptance.paths.join(", ")}`,
      };
    case "base-ci":
      return {
        state: "held",
        reason: "trunk build unconfirmed",
        detail: `${acceptance.revision} ${acceptance.state}`,
      };
    default:
      return {
        state: "held",
        reason: "not accepted",
        detail: acceptance.explanation,
      };
  }
}

// The evaluation's answer and the next story's title as the same backlog
// answer published it, when it was read.
type Decision = {
  readonly outcome: AutomaticStartOutcome;
  readonly title?: string;
};

async function decide(
  attempt: LaunchAttemptRecord,
  nextStory: string,
  inputs: AutomaticStartInputs,
): Promise<Decision> {
  if (!inputs.enabled) return { outcome: { state: "off" } };
  const backlog = await inputs.backlog();
  const entry = backlog?.find((listed) => listed.identity === nextStory);
  if (entry?.list !== queueHeading)
    return {
      ...(entry !== undefined && { title: entry.title }),
      outcome: {
        state: "held",
        reason: "not queued",
        detail:
          backlog === undefined
            ? "The published backlog could not be read."
            : `${nextStory} is not in the published Backlog list.`,
      },
    };
  return {
    outcome: await decideQueued(attempt, entry, inputs),
    title: entry.title,
  };
}

async function decideQueued(
  attempt: LaunchAttemptRecord,
  entry: PublishedEntry,
  inputs: AutomaticStartInputs,
): Promise<AutomaticStartOutcome> {
  const decision = automaticBaseCiDecision(await inputs.baseCi());
  if (decision.state === "held") return decision;
  const { baseCi } = decision;
  let acceptance: Acceptance;
  try {
    acceptance = await inputs.accept(
      inputs.source,
      {
        ...executionRequest(attempt.request, entry),
        ...(baseCi !== undefined && { baseCi }),
      },
      inputs.reportingOrigin,
    );
  } catch (error) {
    return {
      state: "held",
      reason: "start failed",
      detail: error instanceof Error ? error.message : String(error),
    };
  }
  return acceptance.kind === "accepted"
    ? { state: "started", attempt: acceptance.attempt.id }
    : notAccepted(acceptance);
}

// Evaluates the attempt's named next story once and keeps the answer on the
// attempt; undefined when its completion names none or it was evaluated.
export async function startNextStory(
  id: string,
  inputs: AutomaticStartInputs,
): Promise<AutomaticStartOutcome | undefined> {
  const claimed = await claimEvaluation(id);
  const evaluation = claimed?.automaticStart;
  if (claimed === undefined || evaluation === undefined) return undefined;
  const { outcome, title } = await decide(
    claimed,
    evaluation.nextStory,
    inputs,
  );
  await replaceAttempts((kept) =>
    withEvaluation(kept, {
      ...claimed,
      automaticStart: {
        ...evaluation,
        ...(title !== undefined && { title }),
        outcome,
      },
    }),
  );
  return outcome;
}
