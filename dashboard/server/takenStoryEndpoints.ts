// Taken-story comparison endpoints from the published claim and live agent
// profile: story-start from the claim parent (same bound as done stories),
// mode and branch from the live profile, and the live tip to look up as a
// provisional result (`./storyComparisonEndpoints.ts`). No completion or
// landing — Landed stays not-landed until wrap-up.
import { publishedStoryHistory } from "./publishedStoryHistory.ts";
import { agentNameOf } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import { isSafeBranchName } from "../src/authenticatedReadRules.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { runGit, type GitCall } from "./gitRunner.ts";
import { agentProfileDirectoryOf } from "./recordsBesideBacklog.ts";
import type { StoryExecutionMode } from "./storyPublishedEndpointDerived.ts";
import {
  publishedStoryEvidence,
  type ReviewedStory,
} from "./storyPublishedEvidence.ts";
import { liveClaimsAt } from "./takenStoryLiveClaims.ts";

export type TakenStoryEndpointFacts = {
  readonly identity: string;
  readonly mode: StoryExecutionMode;
  readonly storyStart: string;
  readonly agent: string;
  // Live tip whose completed build is the provisional result: story-branch
  // head, or the configured trunk tip for Trunk Mode.
  readonly liveTip: string;
  // Recorded story-branch name when mode is story-branch.
  readonly branch?: string;
};

type TakenClaimGap =
  | { readonly kind: "unavailable"; readonly explanation: string }
  | { readonly kind: "absent" };

export type TakenStoryEndpoints =
  | { readonly kind: "facts"; readonly facts: TakenStoryEndpointFacts }
  | TakenClaimGap;

type TakenClaim = Omit<TakenStoryEndpointFacts, "liveTip"> & {
  readonly claim: string;
  readonly trunk: string;
};

export type TakenClaimRead =
  { readonly kind: "claim"; readonly facts: TakenClaim } | TakenClaimGap;

// The story branch a claim records, when usable: the branch a check must
// cover before its head is the claim's tip. Undefined in Trunk Mode, for a
// gap, or for a missing or unusable name.
function claimedStoryBranch(taken: TakenClaimRead): string | undefined {
  if (taken.kind !== "claim" || taken.facts.mode !== "story-branch")
    return undefined;
  const { branch } = taken.facts;
  return branch !== undefined && isSafeBranchName(branch) ? branch : undefined;
}

async function storyStartOf(
  claim: string,
  call: GitCall,
): Promise<string | undefined> {
  try {
    return (await runGit(["rev-parse", `${claim}^`], call)).stdout.trim();
  } catch {
    return undefined;
  }
}

// Both Review and CI comparison recover the claim and its story-start bound
// from the configured target at the trunk their check confirmed, read in the
// repository `call` names. The caller owns resolving the story branch's tip.
export async function takenStoryClaim(
  source: PublishedSource,
  identity: string,
  call: GitCall & { readonly signal: AbortSignal },
  trunk: string,
): Promise<TakenClaimRead> {
  const story: ReviewedStory = {
    identity,
    profileDirectory: agentProfileDirectoryOf(source),
  };
  const live = await liveClaimsAt(story, trunk, call);
  if ("explanation" in live)
    return { kind: "unavailable", explanation: live.explanation };
  if (live.length === 0) return { kind: "absent" };
  if (live.length > 1) {
    return {
      kind: "unavailable",
      explanation:
        "More than one agent profile names this Taken story, so its comparison endpoints cannot be attributed safely.",
    };
  }
  const [claiming] = live;
  if (claiming === undefined) return { kind: "absent" };
  if (agentNameOf(claiming.agent) === undefined) {
    return {
      kind: "unavailable",
      explanation:
        "The Taken story's live agent profile does not name a usable execution agent.",
    };
  }
  const evidence = await publishedStoryEvidence(
    story,
    trunk,
    publishedStoryHistory(call),
    claiming.agent,
  );
  const [claim] = evidence.claims;
  if (claim === undefined) {
    return {
      kind: "unavailable",
      explanation:
        "Published execution claim history does not establish a claim for this Taken story.",
    };
  }
  const storyStart = await storyStartOf(claim, call);
  if (storyStart === undefined || storyStart === "") {
    return {
      kind: "unavailable",
      explanation:
        "Published execution claim history does not name a usable story-start bound.",
    };
  }
  return {
    kind: "claim",
    facts: {
      identity,
      claim,
      trunk,
      storyStart,
      mode: claiming.mode,
      agent: claiming.agent,
      ...(claiming.mode === "story-branch" && claiming.branch !== undefined
        ? { branch: claiming.branch }
        : {}),
    },
  };
}

// A snapshot of the shared origin check: its trunk and a branch's head, a
// SHA, `null` for a confirmed absence, or undefined when it did not cover
// the branch.
type TakenSnapshot = {
  readonly trunk: string;
  readonly head: (
    branch: string,
  ) => string | null | undefined | Promise<string | null | undefined>;
};

// The claim read at the answering snapshot and that snapshot's live tip:
// the trunk in Trunk Mode, otherwise the claimed branch's head there.
type TakenClaimAndTip<Pin extends TakenSnapshot> = {
  readonly claim: TakenClaimRead;
  readonly pin: Pin;
  readonly tip: string | null | undefined;
};

// Both Review and CI comparison resolve a Taken claim and its tip at one
// answering snapshot. The claim is read at the first pin; a claimed branch
// that pin did not cover is asked of the same refresh with the branch
// required (`requireBranch`, absent when no check may be asked), and the
// claim is read again when that check answers at another trunk, so a claim
// never pairs with a branch head from another snapshot. `claimAt` may
// settle first with an answer of its own, such as Done evidence. A check
// that does not answer leaves the branch unverified at the first pin.
export async function takenClaimAndTip<
  Pin extends TakenSnapshot,
  Read extends TakenClaimRead | { readonly phase: "done" },
  Answer extends Pin | { readonly kind: "unavailable" } | undefined,
>(
  first: Pin,
  claimAt: (trunk: string) => Promise<Read>,
  requireBranch?: (branch: string) => Promise<Answer>,
): Promise<
  | TakenClaimAndTip<Pin>
  | Exclude<Read, TakenClaimRead>
  | Exclude<Answer, Pin | undefined>
> {
  // TypeScript cannot narrow the generic reads by `in`; these name what
  // their constraints already guarantee.
  type Settled = Exclude<Read, TakenClaimRead>;
  type Refusal = Exclude<Answer, Pin | undefined>;
  const readAt = (trunk: string) =>
    claimAt(trunk) as Promise<TakenClaimRead | Settled>;
  const claim = await readAt(first.trunk);
  if ("phase" in claim) return claim;
  const tip = await tipAt(claim, first);
  const branch = claimedStoryBranch(claim);
  if (tip !== undefined || branch === undefined || requireBranch === undefined)
    return { claim, pin: first, tip };
  const answering = (await requireBranch(branch)) as Pin | Refusal | undefined;
  if (answering === undefined) return { claim, pin: first, tip };
  if ("kind" in answering) return answering;
  if (answering.trunk === first.trunk)
    return { claim, pin: answering, tip: await tipAt(claim, answering) };
  const reread = await readAt(answering.trunk);
  if ("phase" in reread) return reread;
  return { claim: reread, pin: answering, tip: await tipAt(reread, answering) };
}

async function tipAt(
  claim: TakenClaimRead,
  pin: TakenSnapshot,
): Promise<string | null | undefined> {
  if (claim.kind === "claim" && claim.facts.mode === "trunk") return pin.trunk;
  const branch = claimedStoryBranch(claim);
  return branch === undefined ? undefined : pin.head(branch);
}

// Why a claimed branch's tip cannot serve: confirmed absent from origin
// (`null`) or not verified by the answering check.
export const uncoveredTipExplanation = (
  target: string,
  tip: null | undefined,
) =>
  tip === null
    ? `The recorded story branch ${target} is no longer published on origin.`
    : `The published head of the recorded story branch ${target} could not be verified.`;
