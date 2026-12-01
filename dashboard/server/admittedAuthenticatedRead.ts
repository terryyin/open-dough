// A local same-origin GET names one configured catalog source.
import type { IncomingMessage } from "node:http";
import type { PublishedSource } from "../src/publishedSource.ts";
import { RefusedRequest, verifyLocalOrigin } from "./localOrigin.ts";
import { configuredProject } from "./projectConfiguration.ts";
import type { Outcome } from "./readOutcome.ts";

export function admittedAuthenticatedRead(
  req: IncomingMessage,
  params: URLSearchParams,
): PublishedSource | Extract<Outcome, { readonly kind: "refused" }> {
  try {
    verifyLocalOrigin(req);
  } catch (error) {
    if (error instanceof RefusedRequest) {
      return { kind: "refused", status: error.status, message: error.message };
    }
    throw error;
  }
  if (req.method !== "GET") {
    return {
      kind: "refused",
      status: 405,
      message: "Only GET is accepted here.",
    };
  }
  const id = params.get("source");
  const source = id === null ? undefined : configuredProject(id);
  return (
    source ?? {
      kind: "refused",
      status: 404,
      message: "Unknown catalog source.",
    }
  );
}
