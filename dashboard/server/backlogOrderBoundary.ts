import { publishBacklogOrder } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-publish.mjs";
import {
  backlogOrderEndpoint,
  backlogOrderRequestSchema,
  type BacklogOrderRequest,
  type BacklogOrderResult,
} from "../src/backlogOrder.ts";
import { githubRepository } from "../src/projectInput.ts";
import {
  checkoutRootProblem,
  isLiteralBranchName,
} from "./executionCheckout.ts";
import {
  githubGitCredentialHelper,
  githubGitOrigin,
} from "./githubGitTransport.ts";
import { runGit } from "./gitRunner.ts";
import { jsonBody } from "./jsonRequestBody.ts";
import { localFolder } from "./localFolder.ts";
import { localJsonEndpoints } from "./localJsonEndpoints.ts";
import { RefusedRequest } from "./localOrigin.ts";
import { configuredProject } from "./projectConfiguration.ts";
import { isSafeRepositoryPath } from "./reachablePaths.ts";
import { requireExactQuery } from "./sessionAdmission.ts";

async function checkoutOrigins(
  localPath: string,
  branch: string,
  signal: AbortSignal,
) {
  const { path: cwd } = localFolder(localPath);
  const options = { cwd, signal, maxBuffer: 64 * 1024 };
  if (await checkoutRootProblem(cwd, options)) return undefined;
  if (!(await isLiteralBranchName(branch, options))) return undefined;
  const urls = async (...args: string[]) => {
    const { stdout } = await runGit(
      ["remote", "get-url", "--all", ...args, "origin"],
      options,
    );
    return stdout.trim().split("\n");
  };
  return [...(await urls()), ...(await urls("--push"))];
}

export function admitBacklogOrder(body: unknown): BacklogOrderRequest {
  const parsed = backlogOrderRequestSchema.safeParse(body);
  if (!parsed.success)
    throw new RefusedRequest(400, "The backlog order request is malformed.");
  return parsed.data;
}

export async function saveBacklogOrder(
  { source, baseRevision, identities }: BacklogOrderRequest,
  signal: AbortSignal,
  {
    lookup = configuredProject,
    inspect = checkoutOrigins,
    publish = publishBacklogOrder,
  } = {},
): Promise<BacklogOrderResult> {
  const project = lookup(source);
  if (!project) throw new RefusedRequest(404, "Unknown configured project.");
  const { repository, ref, backlogPath, localPath } = project;
  if (!isSafeRepositoryPath(backlogPath) || backlogPath.includes("\0")) {
    return {
      status: "failed",
      message: "Check the configured backlog path before saving.",
    };
  }
  const origins = await inspect(localPath, ref, signal).catch(() => undefined);
  if (
    !origins?.length ||
    origins.some((url) => githubRepository(url) !== repository.toLowerCase())
  ) {
    return {
      status: "failed",
      message:
        "Check the configured branch, checkout root and GitHub origin before saving.",
    };
  }
  if (signal.aborted || lookup(source) !== project) {
    return {
      status: "failed",
      message: "Project verification expired. Refresh the Board before saving.",
    };
  }

  // Use the same authenticated GitHub transport as published Board reads,
  // including when the verified execution checkout uses SSH.
  const result = await publish({
    origin: githubGitOrigin(repository),
    credentialHelper: githubGitCredentialHelper,
    branch: ref,
    backlogPath,
    baseRevision,
    identities,
  });
  if (result.status !== "uncertain") return result;
  console.warn(
    "Unconfirmed backlog publication",
    result.workspace,
    result.candidate,
  );
  return { status: result.status, message: result.message };
}

export const installBacklogOrderMiddleware = localJsonEndpoints(
  [backlogOrderEndpoint],
  async (req, pathname, signal) => {
    if (req.method !== "POST")
      throw new RefusedRequest(405, "Only POST is accepted.");
    requireExactQuery(
      new URL(req.url ?? pathname, "http://local"),
      [],
      "backlog order",
    );
    return saveBacklogOrder(
      admitBacklogOrder(await jsonBody(req, signal)),
      signal,
    );
  },
  () => ({
    status: 503,
    body: {
      status: "uncertain",
      message:
        "Could not confirm Save. Check the published backlog before retrying.",
    } satisfies BacklogOrderResult,
  }),
);
