// Review and file reads share story identity admission.
import { workIdentitySchema } from "../src/launchRequest.ts";
import {
  reviewedPublishedSessionSubjectSchema,
  type ReviewedPublishedSessionSubject,
  type ReviewedStorySubject,
} from "../src/reviewedWorkSubject.ts";
import { RefusedRequest } from "./localOrigin.ts";

export function queriedStoryIdentity(url: URL): string {
  const identity = workIdentitySchema.safeParse(
    url.searchParams.get("identity"),
  );
  if (!identity.success)
    throw new RefusedRequest(400, "The review identity is malformed.");
  return identity.data;
}

export function queriedStorySubject(url: URL): ReviewedStorySubject {
  return {
    source: url.searchParams.get("source") ?? "",
    identity: queriedStoryIdentity(url),
  };
}

// The query keys the reviewed subject occupies: its story, and for a
// published session that session and any chosen together with it.
export function queriedSubjectKeys(url: URL): readonly string[] {
  if (!url.searchParams.has("published")) return ["source", "identity"];
  return [
    "source",
    "identity",
    "published",
    ...(url.searchParams.has("together") ? ["together"] : []),
  ];
}

// A published session names its owning story and UUID.
export function queriedPublishedSessionSubject(
  url: URL,
): ReviewedPublishedSessionSubject {
  const parsed = reviewedPublishedSessionSubjectSchema.safeParse({
    ...queriedStorySubject(url),
    published: url.searchParams.get("published"),
    together: url.searchParams.get("together")?.split(","),
  });
  if (!parsed.success)
    throw new RefusedRequest(400, "The review session is malformed.");
  return parsed.data;
}
