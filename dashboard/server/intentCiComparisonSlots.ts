// Shared comparison-slot helpers for Intent's CI comparison read
// (`./intentCiComparisonRead.ts`): provider lookup context, revision-
// build mapping, and Trunk Mode's not-applicable branch slot.
import {
  notLandedYetExplanation,
  type StoryCiComparisonSlot,
} from "../src/storyCiComparison.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import type { RevisionBuildSlot } from "./baseCiRevisionLookup.ts";
import {
  revisionLookupOrGap,
  type RevisionCiProviders,
} from "./baseCiRevisionLookupSource.ts";
import { ciConfiguration } from "./baseCiJudgment.ts";
import type { RevisionCiLookup } from "./baseCiRevisionNearest.ts";
import type { BaseCiJudgment } from "./baseCiNearest.ts";
import type { GitCall } from "./gitRunner.ts";
import { executionCheckout } from "./executionCheckout.ts";

export const notLandedYet: {
  readonly kind: "not-landed";
  readonly explanation: string;
} = {
  kind: "not-landed",
  explanation: notLandedYetExplanation,
};

export const trunkBranchNotApplicable = {
  kind: "not-applicable",
  explanation: "Branch comparison is not applicable for a Trunk Mode story.",
} satisfies RevisionBuildSlot;

function requestedStatusOf(slot: RevisionBuildSlot):
  | {
      readonly requestedStatus: NonNullable<
        RevisionBuildSlot["requestedStatus"]
      >;
    }
  | Record<string, never> {
  return slot.requestedStatus === undefined
    ? {}
    : { requestedStatus: slot.requestedStatus };
}

export async function asComparisonSlot(
  slot: RevisionBuildSlot,
  lookup: RevisionCiLookup,
): Promise<StoryCiComparisonSlot> {
  if (slot.kind !== "build" && slot.kind !== "running")
    return {
      kind: slot.kind,
      explanation: slot.explanation,
      ...requestedStatusOf(slot),
      ...(slot.kind === "none" && slot.awaitingLaterBuild === true
        ? { awaitingLaterBuild: true as const }
        : {}),
    };
  const { adapterAttempt } = slot;
  const adapter =
    adapterAttempt === undefined
      ? undefined
      : {
          ...adapterAttempt,
          runId: String(adapterAttempt.runId),
          attemptId: String(adapterAttempt.attemptId),
        };
  if (slot.kind === "build") {
    return {
      ...slot,
      adapterAttempt: adapter,
      timeWithoutRunnerWaits: await lookup.timeWithoutRunnerWaitsOf(slot),
      ...requestedStatusOf(slot),
    };
  }
  return {
    kind: "running",
    revision: slot.revision,
    subject: slot.subject,
    selection: slot.selection,
    laterWithoutResult: slot.laterWithoutResult,
    ...(slot.laterRunning === true ? { laterRunning: true as const } : {}),
    runUrl: slot.runUrl,
    runId: slot.runId,
    runAttempt: slot.runAttempt,
    ...(adapter === undefined
      ? {}
      : { adapterAttempt: adapter, runBranch: slot.runBranch }),
    ...requestedStatusOf(slot),
  };
}

// An endpoint whose CI could not be read, with why.
export function gapFromUnread(judgment: BaseCiJudgment): {
  readonly kind: "unavailable";
  readonly explanation: string;
} {
  const reason =
    "reason" in judgment && typeof judgment.reason === "string"
      ? judgment.reason
      : "The CI could not be read";
  return { kind: "unavailable", explanation: reason };
}

// The run lookup for one comparison. `settings` names the directory whose CI
// configuration selects the provider and in which adapter commands run
// (absent, the execution checkout); `git` reads revision ancestry and
// subjects (absent, the settings directory).
export async function lookupContext(
  source: PublishedSource,
  signal: AbortSignal,
  storyBranch: string | undefined,
  options: {
    settings?: string;
    git?: GitCall;
    providers?: RevisionCiProviders;
  } = {},
): Promise<
  | {
      readonly call: GitCall;
      readonly workflow: string;
      readonly lookupOrGap: RevisionCiLookup | BaseCiJudgment;
    }
  | { readonly unavailable: string }
> {
  let settings: string;
  try {
    settings = options.settings ?? executionCheckout(source).path;
  } catch (error) {
    return {
      unavailable:
        error instanceof Error ? error.message : "No execution checkout",
    };
  }
  const call: GitCall = options.git ?? {
    cwd: settings,
    signal,
    maxBuffer: 64 * 1024 * 1024,
  };
  return {
    call,
    workflow: ciConfiguration(settings).workflow,
    lookupOrGap: await revisionLookupOrGap(
      source,
      settings,
      call,
      signal,
      storyBranch,
      options.providers,
    ),
  };
}
