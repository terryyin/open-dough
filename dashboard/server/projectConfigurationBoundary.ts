import { ciFollowUpEndpoint } from "../src/ciFollowUp.ts";
import { answerCiFollowUp } from "./ciFollowUpBoundary.ts";
import type { FollowUpRefresh } from "./completedCiFollowUps.ts";
import { storyReviewStateEndpoint } from "../src/storyReviewState.ts";
import { answerStoryReviewStates } from "./storyReviewStates.ts";
import { ReviewStateChanges } from "./reviewStateChanges.ts";
import type { HttpServer } from "vite";
import type { BoundaryMiddlewares } from "./localBoundary.ts";
import { storyNotesEndpoint } from "../src/storyNote.ts";
import { answerStoryNotes, machineStoryNotesFile } from "./storyNotes.ts";
import type { IncomingMessage } from "node:http";
import {
  projectAddEndpoint,
  projectListEndpoint,
  projectSettingsEndpoint,
  projectRemoveEndpoint,
  projectVisibilityEndpoint,
} from "../src/projectConfiguration.ts";
import { ProjectInputProblem } from "../src/projectInput.ts";
import { RefusedRequest } from "./localOrigin.ts";
import { localJsonEndpoints } from "./localJsonEndpoints.ts";
import {
  configuredProject,
  projectSettings,
  publishedProjects,
  removeConfiguredProject,
  setConfiguredProjectHidden,
} from "./projectConfiguration.ts";
import { addProject } from "./projectAddition.ts";
import { jsonBody } from "./jsonRequestBody.ts";

function configuredIdFrom(input: Record<string, unknown>): string {
  if (typeof input["id"] !== "string")
    throw new RefusedRequest(400, "The project request is malformed.");
  if (configuredProject(input["id"]) === undefined)
    throw new RefusedRequest(404, "The project is not configured.");
  return input["id"];
}

async function answer(
  req: IncomingMessage,
  pathname: string,
  signal: AbortSignal,
  refresh: FollowUpRefresh,
  changes: ReviewStateChanges,
) {
  if (pathname === ciFollowUpEndpoint)
    return answerCiFollowUp(req, refresh, signal);
  if (pathname === storyReviewStateEndpoint)
    return answerStoryReviewStates(req, signal, changes);
  if (pathname === storyNotesEndpoint)
    return answerStoryNotes(req, signal, machineStoryNotesFile());
  if (
    pathname === projectListEndpoint ||
    pathname === projectSettingsEndpoint
  ) {
    if (req.method !== "GET")
      throw new RefusedRequest(405, "Only GET is accepted.");
    return pathname === projectSettingsEndpoint
      ? projectSettings()
      : publishedProjects();
  }
  if (req.method !== "POST")
    throw new RefusedRequest(405, "Only POST is accepted.");
  const input = await jsonBody(req, signal);
  if (typeof input !== "object" || input === null)
    throw new RefusedRequest(400, "The project request is malformed.");
  const body = input as Record<string, unknown>;
  if (pathname === projectRemoveEndpoint) {
    const id = configuredIdFrom(body);
    signal.throwIfAborted();
    removeConfiguredProject(id);
    return { projects: publishedProjects() };
  }
  if (pathname === projectVisibilityEndpoint) {
    if (typeof body["hidden"] !== "boolean")
      throw new RefusedRequest(400, "The project request is malformed.");
    const id = configuredIdFrom(body);
    signal.throwIfAborted();
    setConfiguredProjectHidden(id, body["hidden"]);
    return { projects: publishedProjects() };
  }
  if (
    typeof body["githubUrl"] !== "string" ||
    typeof body["localPath"] !== "string"
  )
    throw new RefusedRequest(400, "The project request is malformed.");
  return addProject(
    { githubUrl: body["githubUrl"], localPath: body["localPath"] },
    signal,
  );
}

// Follow-up reads verify their trunk through the server's shared refresh;
// review state changes are the server's own (`./reviewStateChanges.ts`),
// shared with the authenticated read boundary's revision streams.
export const installProjectConfigurationMiddleware =
  (refresh: FollowUpRefresh) =>
  (
    middlewares: BoundaryMiddlewares,
    httpServer: HttpServer | null,
    changes = new ReviewStateChanges(),
  ): (() => void) =>
    localJsonEndpoints(
      [
        projectListEndpoint,
        ciFollowUpEndpoint,
        storyReviewStateEndpoint,
        storyNotesEndpoint,
        projectSettingsEndpoint,
        projectAddEndpoint,
        projectRemoveEndpoint,
        projectVisibilityEndpoint,
      ],
      (req, pathname, signal) =>
        answer(req, pathname, signal, refresh, changes),
      (error) =>
        error instanceof ProjectInputProblem
          ? { status: 400, body: { error: error.message, field: error.field } }
          : {
              status: 503,
              body: {
                error: error instanceof Error ? error.message : String(error),
              },
            },
    )(middlewares, httpServer);
