// Taken-story comparison endpoints from the published claim and live agent
// profile: story-start from the claim parent (same bound as done stories),
// mode and branch from the live profile, and the live tip to look up as a
// provisional result (`./storyComparisonEndpoints.ts`). No completion or
// landing — Landed stays not-landed until wrap-up.
import { publishedStoryHistory } from "./publishedStoryHistory.ts";
import { agentNameOf } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";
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
export function claimedStoryBranch(taken: TakenClaimRead): string | undefined {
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

export { notLandedYet } from "./intentCiComparisonSlots.ts";
