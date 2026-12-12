// Startup settings admission keeps static host aliases distinct from a host
// boundary's transient native offerings.
import type { AgentLaunchRequest } from "../src/agentLaunch.ts";
import { cursorModelVerificationMessage } from "../src/hostDescription.ts";
import { effortBlocked } from "../src/launchEffort.ts";
import { launchHost, type LaunchHost } from "./launchHosts.ts";
import { sessionHostSchema } from "../src/sessionReference.ts";
import { knownSource } from "./sessionAdmission.ts";
import { executionCheckout } from "./executionCheckout.ts";
import { folderExists } from "./localFolder.ts";
import { RefusedRequest } from "./localOrigin.ts";
import { CursorModelLookupError } from "./hosts/cursor/options.ts";

export async function admitLaunchSettings(
  request: AgentLaunchRequest,
  host: LaunchHost,
): Promise<void> {
  // A host's fixed efforts are its whole offering; Codex and Cursor efforts
  // are checked against the chosen model's native offering below.
  const efforts = host.description.efforts;
  if (
    request.effort !== undefined &&
    efforts !== undefined &&
    !efforts.includes(request.effort)
  )
    throw new RefusedRequest(
      400,
      `${host.name} reasoning effort must be one of ${efforts.join(", ")}.`,
    );
  const unoffered =
    host.description.unofferedModelExplanation ??
    `${host.name} does not offer this model.`;
  if (host.options === undefined) {
    if (
      request.model !== undefined &&
      !Object.hasOwn(host.description.models, request.model)
    )
      throw new RefusedRequest(400, unoffered);
    return;
  }
  if (request.model === undefined && request.effort === undefined) return;
  const modelCatalog = host.description.modelCatalog;
  const effortSetting =
    request.host === "cursor" ? "your Grok Build setting" : "the Codex setting";
  const staleEffort = `The selected reasoning effort is no longer supported by this model. Choose a supported effort or use ${effortSetting}.`;
  try {
    const options = await host.options(AbortSignal.timeout(10_000));
    if (
      request.model !== undefined &&
      !options.models.some((item) => item.model === request.model)
    )
      throw new RefusedRequest(400, modelCatalog?.stale ?? unoffered);
    if (request.host === "cursor") {
      if (request.effort !== undefined && request.model === undefined)
        throw new RefusedRequest(
          400,
          "Grok Build reasoning effort requires a chosen model.",
        );
      if (
        request.model !== undefined &&
        effortBlocked(
          options,
          request.model,
          request.effort ?? "",
          request.host,
        )
      )
        throw new RefusedRequest(400, staleEffort);
      return;
    }
    if (
      request.effort !== undefined &&
      request.model !== undefined &&
      effortBlocked(options, request.model, request.effort, request.host)
    )
      throw new RefusedRequest(400, staleEffort);
  } catch (error) {
    if (error instanceof RefusedRequest) throw error;
    if (error instanceof CursorModelLookupError)
      throw new RefusedRequest(
        503,
        cursorModelVerificationMessage(error.message, error.recovery),
      );
    throw new RefusedRequest(
      503,
      modelCatalog?.unverified ??
        `${host.name} model choices could not be verified.`,
    );
  }
}

// Startup option discovery uses the same host and project admission as launch settings.
export type AdmittedHostOptions = {
  readonly kind: "host-options";
  readonly cwd?: string;
  readonly host: LaunchHost;
};
export async function hostOptionsRequest(
  url: URL,
): Promise<AdmittedHostOptions> {
  const source = knownSource(url.searchParams.get("source"));
  const identity = sessionHostSchema.safeParse(url.searchParams.get("host"));
  const host = identity.success ? launchHost(identity.data) : undefined;
  if (host?.options === undefined)
    throw new RefusedRequest(400, "This host cannot offer startup choices.");
  if (!(await folderExists(executionCheckout(source))))
    throw new RefusedRequest(
      404,
      "The execution checkout is not available on this machine.",
    );
  return {
    kind: "host-options",
    host,
    ...(url.searchParams.get("context") === "project"
      ? { cwd: executionCheckout(source).path }
      : {}),
  };
}
