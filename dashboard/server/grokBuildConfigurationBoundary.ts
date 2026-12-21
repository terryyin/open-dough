import type { IncomingMessage } from "node:http";
import {
  grokBuildConfigurationEndpoint,
  grokBuildRemoveEndpoint,
  grokBuildSaveEndpoint,
} from "../src/grokBuildConfiguration.ts";
import { RefusedRequest } from "./localOrigin.ts";
import { jsonBody } from "./jsonRequestBody.ts";
import { localJsonEndpoints } from "./localJsonEndpoints.ts";
import {
  GrokBuildCredentialProblem,
  readGrokBuildAPIKey,
  removeGrokBuildAPIKey,
  saveGrokBuildAPIKey,
} from "./grokBuildCredential.ts";

async function answer(
  req: IncomingMessage,
  pathname: string,
  signal: AbortSignal,
) {
  if (pathname === grokBuildConfigurationEndpoint) {
    if (req.method !== "GET")
      throw new RefusedRequest(405, "Only GET is accepted.");
    return { configured: readGrokBuildAPIKey() !== undefined };
  }
  if (req.method !== "POST")
    throw new RefusedRequest(405, "Only POST is accepted.");
  const input = await jsonBody(req, signal);
  if (typeof input !== "object" || input === null || Array.isArray(input))
    throw new RefusedRequest(
      400,
      "The Grok Build configuration request is malformed.",
    );
  signal.throwIfAborted();
  if (pathname === grokBuildRemoveEndpoint) {
    if (Object.keys(input).length !== 0)
      throw new RefusedRequest(400, "The removal request is malformed.");
    removeGrokBuildAPIKey();
    return { configured: false };
  }
  if (
    Object.keys(input).length !== 1 ||
    !("apiKey" in input) ||
    typeof input.apiKey !== "string"
  )
    throw new RefusedRequest(400, "The API key request is malformed.");
  const apiKey = input.apiKey.trim();
  if (!apiKey)
    throw new RefusedRequest(
      400,
      "Enter an API key before saving. The previous key was kept.",
    );
  if (/[\r\n]/.test(apiKey))
    throw new RefusedRequest(400, "Enter an API key on a single line.");
  saveGrokBuildAPIKey(apiKey);
  return { configured: true };
}

export const installGrokBuildConfigurationMiddleware = localJsonEndpoints(
  [
    grokBuildConfigurationEndpoint,
    grokBuildSaveEndpoint,
    grokBuildRemoveEndpoint,
  ],
  answer,
  (error) => ({
    status: 503,
    body: {
      error:
        error instanceof GrokBuildCredentialProblem
          ? error.message
          : "Grok Build configuration could not be updated. Retry the operation.",
    },
  }),
);
