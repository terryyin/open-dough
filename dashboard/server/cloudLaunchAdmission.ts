// Hosted work starts with a verified published story and owns its assignment.
// No kept local workspace, reporting client, or machine path can move with it.
import { interpretPublishedBacklog } from "../src/publishedBacklog.ts";
import { cloudExecutionEligible } from "../src/cloudStory.ts";
import type { WorkEntry } from "../src/publishedWork.ts";
import { snapshotRepositoryPath } from "../src/sourceLink.ts";
import { dependenciesFor } from "../src/storyDependencies.ts";
import { peekRecordedApproach } from "../src/storyPreparation.ts";
import {
  preparationForPeek,
  recordedPlanPathFor,
} from "../src/workEntryFacts.ts";
import { cloudBaseCiStartAnswer } from "./baseCiStartGate.ts";
import { establishesStart } from "./executionStartCommands.ts";
import type { StoryLaunchRequest } from "../src/launchRequest.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import type { LaunchMachine } from "./launchPreAcceptance.ts";
import { establishesPreparation } from "./preparationCommand.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import { publishedLaunchSnapshot } from "./publishedMembership.ts";
import { git, repositoryOf } from "./startGit.ts";
import { admissionBound } from "./storyReviewHistoricalFileAdmission.ts";

function refused(explanation: string) {
  return { kind: "failed", reason: "start-refused", explanation } as const;
}

// Re-read just this story and its associated plan at the fresh membership
// pin. Browser facts may have changed since the dialog was opened.
async function eligibleExecution(
  source: PublishedSource,
  revision: string,
  entry: WorkEntry,
  read: (path: string) => Promise<string>,
) {
  const path = snapshotRepositoryPath(entry.canonical, source.backlogPath);
  if (!path) return false;
  const text = await read(path);
  const peek = peekRecordedApproach(text, entry.canonical.recorded);
  const planPath = recordedPlanPathFor(path, peek);
  if (!planPath) return false;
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
  return cloudExecutionEligible({ preparation, dependencies }, planSource);
}

export async function pinCloudRequest(
  source: PublishedSource,
  request: StoryLaunchRequest,
  refresh: ProjectRefresh,
  machine: LaunchMachine,
) {
  if (
    request.host !== "codex" ||
    request.policy !== undefined ||
    request.model !== undefined ||
    request.effort !== undefined ||
    request.options?.length ||
    request.attachmentClaims?.length ||
    request.attachments !== undefined
  )
    return refused(
      `Codex Cloud requires tracked ${request.workflow} with default settings and no attachments.`,
    );

  const folder = machine.checkout(source);
  if (await machine.keptStart(source.id, request.identity, request.workflow))
    return refused("Resume the existing local start on this machine.");
  const installed =
    request.workflow === "execution"
      ? establishesStart
      : establishesPreparation;
  if (!(await installed(folder, request.host)))
    return refused(
      `The project needs installed tracked ${request.workflow} support for Codex Cloud.`,
    );
  const origin = await git(folder, ["config", "--get", "remote.origin.url"]);
  if (repositoryOf(origin) !== source.repository.toLowerCase())
    return refused(
      `The checkout origin does not match ${source.repository}. Codex Cloud was not started.`,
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
    if (request.workflow === "execution") {
      const read = refresh.pinned.reader(source, revision, signal, {
        requireReadable: true,
      });
      if (!(await eligibleExecution(source, revision, entry, read)))
        return refused(
          "Cloud execution requires a Ready Trunk Mode story with no blocking dependencies. Refresh the Board before starting.",
        );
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
      `Could not verify the published story for Codex Cloud. ${detail}`,
    );
  }
}
