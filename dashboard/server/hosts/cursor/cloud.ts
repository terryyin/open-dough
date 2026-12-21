// One hosted Grok Build agent for a published revision. The id is chosen
// before the create, sent once, and recovered with GET when that response is
// missing or reports the id already exists. A refusal saves no session.
import { randomUUID } from "node:crypto";
import { developerPart } from "../../../src/launchAttachments.ts";
import type { CursorCloudSession } from "../../../src/hostSession.ts";
import type { StoryLaunchRequest } from "../../../src/launchRequest.ts";
import type { PublishedSource } from "../../../src/publishedSource.ts";
import { storyCommand } from "../../../src/storyCommand.ts";
import type { CloudSubmission } from "../../cloudSubmission.ts";
import {
  GrokBuildCredentialProblem,
  readGrokBuildAPIKey,
} from "../../grokBuildCredential.ts";
import { launchSessionName, type HostLaunch } from "../../hostLaunch.ts";
import type { LaunchRecording } from "../../launchRecording.ts";
import {
  agentFrom,
  agentRecord,
  errorMessage,
  providerBranch,
  type Agent,
} from "./cloudDocument.ts";

const cloudApi = "https://api.cursor.com";

type Refused = Exclude<HostLaunch, { kind: "launched" }>;

function agentsUrl(): URL {
  const override = process.env["DOUGH_CURSOR_CLOUD_API"];
  if (override === undefined) return new URL("/v1/agents", cloudApi);
  const parsed = new URL(override);
  if (parsed.hostname !== "127.0.0.1")
    throw new Error("The cloud API override is only for a local create.");
  return new URL("/v1/agents", parsed);
}

function waitEnded(signal: AbortSignal): boolean {
  return signal.aborted;
}

function refused(explanation: string): Refused {
  return { kind: "failed", reason: "refused", explanation };
}

function promptFor(request: StoryLaunchRequest, instruction: string): string {
  return [storyCommand("cursor", request), instruction, developerPart(request)]
    .filter((part) => part !== undefined && part !== "")
    .join("\n\n");
}

function createBody(
  id: string,
  repository: string,
  revision: string,
  text: string,
) {
  return {
    prompt: { text },
    repos: [
      {
        url: `https://github.com/${repository}`,
        startingRef: revision,
      },
    ],
    workOnCurrentBranch: false,
    autoCreatePR: false,
    agentId: id,
  };
}

async function call(
  key: string,
  url: URL,
  signal: AbortSignal,
  body?: string,
): Promise<Response | undefined> {
  try {
    return await fetch(url, {
      method: body === undefined ? "GET" : "POST",
      signal,
      headers: {
        Authorization: `Basic ${Buffer.from(`${key}:`).toString("base64")}`,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(body === undefined ? {} : { body }),
    });
  } catch {
    return undefined;
  }
}

async function confirmed(
  response: Response | undefined,
  id: string,
): Promise<Agent | undefined> {
  if (response === undefined || !response.ok) return undefined;
  try {
    return agentFrom(await response.json(), id);
  } catch {
    return undefined;
  }
}

async function recover(
  key: string,
  id: string,
  signal: AbortSignal,
): Promise<Agent | undefined> {
  const url = new URL(
    `/v1/agents/${encodeURIComponent(id)}`,
    agentsUrl().origin,
  );
  return confirmed(await call(key, url, signal), id);
}

// One GET of an agent this create already chose. It sends no prompt.
export async function readCursorCloudAgent(
  id: string,
  signal: AbortSignal,
): Promise<{ readonly status: string; readonly branch?: string } | undefined> {
  let key: string | undefined;
  try {
    key = readGrokBuildAPIKey();
  } catch (error) {
    if (error instanceof GrokBuildCredentialProblem) return undefined;
    throw error;
  }
  if (key === undefined) return undefined;
  let origin: string;
  try {
    origin = agentsUrl().origin;
  } catch {
    return undefined;
  }
  const response = await call(
    key,
    new URL(`/v1/agents/${encodeURIComponent(id)}`, origin),
    signal,
  );
  if (response === undefined || !response.ok) return undefined;
  try {
    const document = agentRecord(await response.json());
    const status = document?.["status"];
    if (document === undefined || typeof status !== "string") return undefined;
    const branch = providerBranch(document);
    return { status, ...(branch === undefined ? {} : { branch }) };
  } catch {
    return undefined;
  }
}

export async function launchCursorCloud(
  source: PublishedSource,
  request: StoryLaunchRequest,
  cloud: CloudSubmission | undefined,
  signal: AbortSignal,
  record: LaunchRecording | undefined,
): Promise<HostLaunch> {
  if (!record || !cloud)
    throw new Error(
      "Grok Build cloud needs a verified published checkout and independent recording.",
    );
  const revision = request.cloudRevision;
  if (revision === undefined)
    throw new Error("The launch names no verified published revision.");
  let key: string | undefined;
  try {
    key = readGrokBuildAPIKey();
  } catch (error) {
    if (error instanceof GrokBuildCredentialProblem)
      return refused(`${error.message} Nothing was submitted.`);
    throw error;
  }
  if (key === undefined)
    return refused(
      "No Grok Build API key is saved. Add one in System settings. Nothing was submitted.",
    );
  if (signal.aborted)
    return {
      kind: "uncertain",
      reason: "timed-out",
      explanation:
        "The launch wait ended before Grok Build cloud was asked. Nothing was submitted.",
    };
  const id = `bc-${randomUUID()}`;
  const text = promptFor(request, cloud.instruction);
  const response = await call(
    key,
    agentsUrl(),
    signal,
    JSON.stringify(createBody(id, source.repository, revision, text)),
  );
  const created = await confirmed(response, id);
  const lost =
    created === undefined &&
    (response === undefined || response.ok || response.status === 409);
  const agent = created ?? (lost ? await recover(key, id, signal) : undefined);
  if (agent === undefined) {
    if (waitEnded(signal))
      return {
        kind: "uncertain",
        reason: "timed-out",
        explanation: `The launch wait ended before Grok Build cloud confirmed ${id}. Nothing further was submitted.`,
      };
    const message =
      response === undefined || response.ok || response.status === 409
        ? undefined
        : errorMessage(await response.json().catch(() => undefined));
    return refused(
      message === undefined
        ? `Grok Build cloud did not confirm ${id}. Nothing further was submitted.`
        : `Grok Build cloud refused the start. ${message} Nothing was submitted.`,
    );
  }
  const session: CursorCloudSession = {
    host: "cursor",
    location: "cloud",
    sessionId: id,
    name: launchSessionName(source, request),
    url: agent.url,
    ...(agent.branch === undefined ? {} : { branch: agent.branch }),
  };
  try {
    await record.session(session, { state: "confirmed", instruction: text });
  } catch {
    return {
      kind: "uncertain",
      reason: "unconfirmed",
      explanation: `Grok Build cloud started ${id}. The dashboard could not save it. Nothing further was submitted.`,
    };
  }
  return { kind: "launched", session, sessionState: { kind: "unknown" } };
}
