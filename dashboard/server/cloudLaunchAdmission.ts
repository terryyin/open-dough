// Hosted work starts with a verified published story and owns its assignment.
// No kept local workspace, reporting client, or machine path can move with it.
import { interpretPublishedBacklog } from "../src/publishedBacklog.ts";
import {
  cloudExecutionOfferRefusal,
  cloudExecutionRefusal,
  cloudHostRefusal,
  cloudName,
  cloudTakesSettings,
} from "../src/cloudStory.ts";
import type { WorkEntry } from "../src/publishedWork.ts";
import { snapshotRepositoryPath } from "../src/sourceLink.ts";
import { dependenciesFor } from "../src/storyDependencies.ts";
import { peekRecordedApproach } from "../src/storyPreparation.ts";
import {
  preparationForPeek,
  recordedPlanPathFor,
} from "../src/workEntryFacts.ts";
import { cloudBaseCiStartAnswer } from "./baseCiStartGate.ts";
import {
  isCloudRequest,
  storyLaunchRequestSchema,
  type AgentLaunchRequest,
  type StoryLaunchRequest,
} from "../src/launchRequest.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import type { LaunchMachine } from "./launchPreAcceptance.ts";
import { hostDescription } from "../src/hostDescription.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import { RefusedRequest } from "./localOrigin.ts";
import { publishesHostedStart } from "./publishedHostedStart.ts";
import { publishedLaunchSnapshot } from "./publishedMembership.ts";
import { git, repositoryOf } from "./startGit.ts";
import { admissionBound } from "./storyReviewHistoricalFileAdmission.ts";

function refused(explanation: string) {
  return { kind: "failed", reason: "start-refused", explanation } as const;
}

// Refuses a browser's `request`, sent as `value`, that names what only the
// server decides. Cloud work has one mode and default settings, so a field
// outside the contract, such as a mode, is refused rather than ignored.
export function refuseForgedCloudRequest(
  request: AgentLaunchRequest,
  value: unknown,
) {
  if (request.workflow !== "ad-hoc" && request.cloudRevision !== undefined)
    throw new RefusedRequest(400, "The published revision is server-owned.");
  if (
    isCloudRequest(request) &&
    !storyLaunchRequestSchema.strict().safeParse(value).success
  )
    throw new RefusedRequest(
      400,
      "The cloud launch request asks for something cloud work does not offer.",
    );
}

// Re-read just this story and its associated plan at the fresh membership
// pin. Browser facts may have changed since the dialog was opened. Answers why
// the story cannot be executed in the cloud, or nothing when it can.
async function executionRefusal(
  source: PublishedSource,
  revision: string,
  entry: WorkEntry,
  read: (path: string) => Promise<string>,
) {
  const path = snapshotRepositoryPath(entry.canonical, source.backlogPath);
  if (!path) return "The story's published seed could not be found.";
  const text = await read(path);
  const peek = peekRecordedApproach(text, entry.canonical.recorded);
  const planPath = recordedPlanPathFor(path, peek);
  if (!planPath) return cloudExecutionRefusal({}, undefined);
  const planSource = path === planPath ? text : await read(planPath);
  const canonical = new Map([[path, text]]);
  const preparation = preparationForPeek(
    entry,
    path,
    planPath,
    peek,
    canonical,
    new Map([[planPath, planSource]]),
    new Map(),
    source.backlogPath,
  );
  const dependencies = dependenciesFor(
    entry,
    path,
    canonical,
    new Map(),
    source,
    revision,
  );
  return cloudExecutionRefusal({ preparation, dependencies }, planSource);
}

export async function pinCloudRequest(
  source: PublishedSource,
  request: StoryLaunchRequest,
  refresh: ProjectRefresh,
  machine: LaunchMachine,
) {
  const cloud = cloudName(request.host);
  const unsupported =
    cloudHostRefusal(request.host) ??
    cloudExecutionOfferRefusal(request.host, request.workflow);
  if (unsupported !== undefined) return refused(unsupported);
  const takesSettings = cloudTakesSettings(request.host);
  if (
    (!takesSettings &&
      (request.model !== undefined || request.effort !== undefined)) ||
    request.policy !== undefined ||
    request.options?.length ||
    request.attachmentClaims?.length ||
    request.attachments !== undefined
  )
    return refused(
      `${cloud} requires tracked ${request.workflow} with ${takesSettings ? "the standard session policy, no workflow options, and no attachments" : "default settings and no attachments"}.`,
    );

  const folder = machine.checkout(source);
  if (await machine.keptStart(source.id, request.identity, request.workflow))
    return refused("Resume the existing local start on this machine.");
  const origin = await git(folder, ["config", "--get", "remote.origin.url"]);
  if (repositoryOf(origin) !== source.repository.toLowerCase())
    return refused(
      `The checkout origin does not match ${source.repository}. ${cloud} was not started.`,
    );

  try {
    const signal = admissionBound();
    const { backlog, revision } = await publishedLaunchSnapshot(
      refresh,
      source,
      signal,
    );
    const entry = interpretPublishedBacklog(
      backlog,
      revision,
      source,
    ).backlog.find((story) => story.identity === request.identity);
    if (!entry)
      return refused(
        "The story is no longer queued on origin. Refresh the Board before starting.",
      );
    const read = refresh.pinned.reader(source, revision, signal, {
      requireReadable: true,
    });
    if (!(await publishesHostedStart(request, read)))
      return refused(
        `The published project needs an Open Dough update before ${hostDescription(request.host).name} can run tracked ${request.workflow} in the cloud. Update it, publish the update, and start again.`,
      );
    if (request.workflow === "execution") {
      const refusal = await executionRefusal(source, revision, entry, read);
      if (refusal !== undefined)
        return refused(`${refusal} Refresh the Board before starting.`);
      const answer = await cloudBaseCiStartAnswer(
        source,
        folder,
        revision,
        request.baseCi,
      );
      if (answer !== undefined) return answer;
    }
    return { ...request, cloudRevision: revision };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return refused(
      `Could not verify the published story for ${cloud}. ${detail}`,
    );
  }
}
