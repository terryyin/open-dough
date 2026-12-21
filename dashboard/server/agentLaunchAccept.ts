// Pre-admission answers for a launch request: matching live work, recoverable
// ad hoc continuation, follow-up context resolution, and writer/pre-acceptance
// checks. A new attempt that chose no effort takes its host's default effort.
// Deferred starts and refused context reads abandon attachment claims.

import {
  laterAttempt,
  needsReconciliation,
  type Acceptance,
  type AgentLaunchRequest,
  type AttemptObservation,
} from "../src/agentLaunch.ts";
import { hostDescription } from "../src/hostDescription.ts";
import { isCloudRequest, sameLaunch } from "../src/launchRequest.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import {
  followUpContextInput,
  withFollowUpContext,
  type FollowUpContextInput,
} from "./followUpAdmission.ts";
import {
  abandonAttachmentClaims,
  answerWithoutAttachmentClaims,
  withClaimAttachmentDigests,
} from "./launchAttachmentClaims.ts";
import type { LaunchAttemptOwner } from "./launchAttemptOwner.ts";
import {
  machineLaunch,
  preAcceptanceAnswer,
  preContinuationAnswer,
  replacementWriterBlock,
  type LaunchMachine,
} from "./launchPreAcceptance.ts";
import type { AttemptRun } from "./launchAttemptSettlement.ts";
import { pinCloudRequest } from "./cloudLaunchAdmission.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import type { StartProgress } from "./startProgress.ts";

// Continues the kept attempt `id` through the same pre-launch checks and run.
export function continueKeptAttempt(
  owner: LaunchAttemptOwner,
  source: PublishedSource,
  id: string,
  progress: StartProgress,
  run: AttemptRun,
  refresh: ProjectRefresh,
  machine: LaunchMachine = machineLaunch,
): Promise<Acceptance> {
  return owner.continueAttempt(
    source.id,
    id,
    (request) =>
      preContinuationAnswer(source, id, request, progress, refresh, machine),
    run,
    machine,
  );
}

export async function acceptLaunchRequest(
  owner: LaunchAttemptOwner,
  source: PublishedSource,
  request: AgentLaunchRequest,
  run: AttemptRun,
  continueRequest: (id: string) => Promise<Acceptance>,
  refresh: ProjectRefresh,
  reportingOrigin?: string,
  machine: LaunchMachine = machineLaunch,
  // A follow-up's context reads; by default through the same refresh.
  followUpInput: FollowUpContextInput = followUpContextInput(refresh),
): Promise<Acceptance> {
  // Digests from claim bytes identify images before claims are consumed, so
  // sameLaunch matches a wire Start to a retained attempt by content.
  const identified = withClaimAttachmentDigests(request);
  const claims = identified.attachmentClaims;
  // A matching live launch is answered before its evidence can be mistaken
  // for a retry. Settled recoverable session starts reuse locked continuation.
  const submitted = owner.submitted(identified);
  if (submitted !== undefined)
    return answerWithoutAttachmentClaims(claims, () => submitted);
  if (identified.workflow === "ad-hoc") {
    const { attempts } = await owner.attempts(machine);
    const retained = attempts
      .filter((attempt) => sameLaunch(attempt.request, identified))
      .reduce<AttemptObservation | undefined>(laterAttempt, undefined);
    if (
      retained !== undefined &&
      (needsReconciliation(retained) ||
        (identified.followUp !== undefined && retained.running))
    ) {
      return answerWithoutAttachmentClaims(claims, () =>
        continueRequest(retained.id),
      );
    }
  }
  // A matching attempt already keeps its context and effort. Resolve only the
  // request that would otherwise be accepted as a new attempt.
  let resolved: AgentLaunchRequest;
  try {
    resolved = await withFollowUpContext(
      withDefaultEffort(identified),
      source,
      followUpInput,
    );
  } catch (error) {
    abandonAttachmentClaims(claims);
    throw error;
  }
  const blocked = await replacementWriterBlock(source, resolved, machine);
  if (blocked !== undefined)
    return answerWithoutAttachmentClaims(claims, () => blocked);
  const answer = await preAcceptanceAnswer(source, resolved, refresh, machine);
  if (answer !== undefined)
    return answerWithoutAttachmentClaims(claims, () => answer);
  if (isCloudRequest(resolved)) {
    const pinned = await pinCloudRequest(source, resolved, refresh, machine);
    if ("kind" in pinned)
      return answerWithoutAttachmentClaims(claims, () => pinned);
    return owner.accept(pinned, run, undefined, machine);
  }
  return owner.accept(resolved, run, reportingOrigin, machine);
}

// A new local attempt that chose no effort runs at its host's default, if any.
// Cloud work takes the cloud's own settings.
function withDefaultEffort(request: AgentLaunchRequest): AgentLaunchRequest {
  const effort = hostDescription(request.host).defaultEffort;
  return request.effort !== undefined ||
    effort === undefined ||
    isCloudRequest(request)
    ? request
    : { ...request, effort };
}
