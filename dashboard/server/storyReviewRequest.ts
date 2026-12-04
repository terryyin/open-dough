// The review read's adapter: the query's exact shape becomes one typed read.
// Refusals of that shape answer here; the kept records decide the rest in the
// handler (`storyReview` in `./storyReview.ts`).
import type {
  HistoricalSessionReviewRead,
  HistoricalSessionScope,
  PublishedSessionReviewRead,
  StoryReviewRead,
} from "../src/storyReviewRead.ts";
import type { ReviewedStorySubject } from "../src/reviewedWorkSubject.ts";
import { commitIdSchema } from "../src/launchLanding.ts";
import { RefusedRequest } from "./localOrigin.ts";
import {
  queriedPublishedSessionSubject,
  queriedStorySubject,
  queriedSubjectKeys,
} from "./reviewedWorkSubjectAdmission.ts";
import { requireExactQuery } from "./sessionAdmission.ts";
import { isSessionId } from "../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";

export interface AdmittedStoryReview {
  readonly kind: "story-review";
  readonly read:
    | (StoryReviewRead & { readonly subject: ReviewedStorySubject })
    | PublishedSessionReviewRead
    | HistoricalSessionReviewRead;
}

// A range position, when named, is spelled canonically.
function requireCanonicalRun(run: string | null) {
  if (run !== null && !/^(0|[1-9]\d*)$/.test(run))
    throw new RefusedRequest(400, "The review run is malformed.");
}

// A historical read names only the project, the recovered UUID, the history's
// pin and a range position; any other scope is refused by the exact query.
function historicalSessionReviewRead(url: URL): HistoricalSessionReviewRead {
  const params = url.searchParams;
  const run = params.get("run");
  requireExactQuery(
    url,
    ["source", "recovered", "pin", ...(run === null ? [] : ["run"])],
    "review",
  );
  requireCanonicalRun(run);
  return {
    ...historicalSessionScope(params),
    ...(run === null ? {} : { run }),
  };
}

// The recovered session a historical review or file read names: the project,
// a well-formed UUID and the history's commit pin.
export function historicalSessionScope(
  params: URLSearchParams,
): HistoricalSessionScope {
  const source = params.get("source") ?? "";
  const recovered = params.get("recovered") ?? "";
  const pin = params.get("pin") ?? "";
  if (!isSessionId(recovered) || !commitIdSchema.safeParse(pin).success)
    throw new RefusedRequest(400, "The historical session read is malformed.");
  return { source, recovered, pin };
}

function identityReviewRead(
  url: URL,
): StoryReviewRead & { readonly subject: ReviewedStorySubject } {
  const reference = url.searchParams.get("reference");
  const run = url.searchParams.get("run");
  const completed = url.searchParams.get("completed");
  const taken = url.searchParams.get("taken");
  const historical = url.searchParams.get("historical");
  const initialSync = url.searchParams.get("initialSync");
  requireExactQuery(
    url,
    [
      ...queriedSubjectKeys(url),
      ...(reference === null ? [] : ["reference"]),
      ...(run === null ? [] : ["run"]),
      ...(completed === null ? [] : ["completed"]),
      ...(taken === null ? [] : ["taken"]),
      ...(historical === null ? [] : ["historical"]),
      ...(initialSync === null ? [] : ["initialSync"]),
    ],
    "review",
  );
  if (
    taken !== null &&
    (taken !== "true" ||
      completed !== null ||
      reference !== null ||
      run !== null)
  )
    throw new RefusedRequest(400, "The Taken review request is malformed.");
  if (completed !== null && completed !== "true")
    throw new RefusedRequest(400, "The completed review request is malformed.");
  if (historical !== null && (historical !== "true" || completed !== "true"))
    throw new RefusedRequest(
      400,
      "The historical review request is malformed.",
    );
  const subject = queriedStorySubject(url);
  if (reference !== null && run !== null)
    throw new RefusedRequest(400, "The review names two run identities.");
  if (
    initialSync !== null &&
    initialSync !== "true" &&
    !commitIdSchema.safeParse(initialSync).success
  )
    throw new RefusedRequest(
      400,
      "The initial sync continuation is malformed.",
    );
  return {
    subject,
    ...(reference === null ? {} : { reference }),
    ...(run === null ? {} : { run }),
    ...(completed === null ? {} : { completed: true }),
    ...(taken === null ? {} : { taken: true }),
    ...(historical === null ? {} : { historical: true }),
    ...(initialSync === null
      ? {}
      : {
          initialSync: initialSync === "true" ? (true as const) : initialSync,
        }),
  };
}

export function storyReviewRequest(url: URL): AdmittedStoryReview {
  if (url.searchParams.has("recovered"))
    return { kind: "story-review", read: historicalSessionReviewRead(url) };
  if (url.searchParams.has("published")) {
    // Only a single published session chooses one of its ranges; sessions
    // chosen together always read every selected range.
    const run = url.searchParams.has("together")
      ? null
      : url.searchParams.get("run");
    requireExactQuery(
      url,
      [...queriedSubjectKeys(url), ...(run === null ? [] : ["run"])],
      "review",
    );
    requireCanonicalRun(run);
    return {
      kind: "story-review",
      read: {
        subject: queriedPublishedSessionSubject(url),
        ...(run === null ? {} : { run }),
      },
    };
  }
  return { kind: "story-review", read: identityReviewRead(url) };
}
