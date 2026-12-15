// Hosted work starts with a verified published story and owns its assignment.
// No kept local workspace, reporting client, or machine path can move with it.
import { queueHeading } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-document.mjs";
import type { StoryLaunchRequest } from "../src/launchRequest.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import type { LaunchMachine } from "./launchPreAcceptance.ts";
import { establishesPreparation } from "./preparationCommand.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import { publishedMembership } from "./publishedMembership.ts";
import { git, repositoryOf } from "./startGit.ts";
import { admissionBound } from "./storyReviewHistoricalFileAdmission.ts";

function refused(explanation: string) {
  return { kind: "failed", reason: "start-refused", explanation } as const;
}

export async function pinCloudRequest(
  source: PublishedSource,
  request: StoryLaunchRequest,
  refresh: ProjectRefresh,
  machine: LaunchMachine,
) {
  if (
    request.host !== "codex" ||
    request.workflow !== "refinement" ||
    request.policy !== undefined ||
    request.model !== undefined ||
    request.effort !== undefined ||
    request.options?.length ||
    request.attachmentClaims?.length ||
    request.attachments !== undefined
  )
    return refused(
      "Codex Cloud requires tracked refinement with default settings and no attachments.",
    );

  const folder = machine.checkout(source);
  if (await machine.keptStart(source.id, request.identity, request.workflow))
    return refused("Resume the existing local start on this machine.");
  if (!(await establishesPreparation(folder, request.host)))
    return refused(
      "The project needs installed tracked refinement support for Codex Cloud.",
    );
  const origin = await git(folder, ["config", "--get", "remote.origin.url"]);
  if (repositoryOf(origin) !== source.repository.toLowerCase())
    return refused(
      `The checkout origin does not match ${source.repository}. Codex Cloud was not started.`,
    );

  try {
    const { entry, revision } = await publishedMembership(
      refresh,
      source,
      request.identity,
      admissionBound(),
    );
    if (entry?.list !== queueHeading)
      return refused(
        "The story is no longer queued on origin. Refresh the Board before starting.",
      );
    return { ...request, cloudRevision: revision };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return refused(
      `Could not verify the published story for Codex Cloud. ${detail}`,
    );
  }
}
