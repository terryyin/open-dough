// The browser's requests to the local authenticated read boundary
// (`../server/authenticatedRead.ts`), shared by every published-state read
// (`./authenticatedRead.ts`, `./authenticatedBranchRead.ts`): an ordinary
// same-origin `fetch` whose refusal or failure becomes a `ReadProblem` naming
// what was being read. It keeps the page's record of GitHub's rate limit
// (`./readingLimit.ts`). What it answers crossed a process/HTTP boundary, so
// each reader checks it as external input.

import { z } from "zod";
import {
  authenticatedReadEndpoint,
  commitShaPattern,
  longestDirectedWaitSeconds,
  notAskedOfGitHub,
  type AuthenticatedReadOptions,
} from "./authenticatedReadRules.ts";
import { boardRequest } from "./heldBoardAnswers.ts";
import { ReadProblem } from "./readProblem.ts";
import { noteLimit, noteWithheld, standingLimit } from "./readingLimit.ts";

export const commitSha = z.string().regex(commitShaPattern);

// Eligibility comes from the boundary's classification.
export const transientReadRecovery = z.literal("transient").optional();

// A file published at a pinned revision: its repository path and raw text.
export const publishedFile = z.object({
  path: z.string().min(1),
  text: z.string(),
});
export type PublishedFile = z.infer<typeof publishedFile>;

const errorAnswer = z.object({
  error: z.string().min(1),
  retryAfterSeconds: z
    .number()
    .int()
    .min(0)
    .max(longestDirectedWaitSeconds)
    .optional(),
  recovery: transientReadRecovery,
});

// While the page's limit stands (`./readingLimit.ts`), withhold reads that
// always ask GitHub. A limited answer from the boundary sets or extends that
// limit. Either limited problem carries `reading` and when reading resumes.
export async function authenticatedGet(
  query: string,
  reading: string,
  signal: AbortSignal,
  options: AuthenticatedReadOptions = {},
): Promise<unknown> {
  const standing = options.asksGitHub === true ? standingLimit() : undefined;
  if (standing !== undefined) {
    noteWithheld();
    throw new ReadProblem(notAskedOfGitHub(reading), {
      reading,
      resumesAt: standing,
    });
  }
  return (await fetchRead(query, reading, signal)).body;
}

// A reader may accept a Board record as a future transfer baseline once
// it has validated the entire answer, including the requested pin and path.
export async function boardGet(
  query: string,
  reading: string,
  signal: AbortSignal,
) {
  const request = boardRequest(query, signal);
  const { response, body } = await fetchRead(
    query,
    reading,
    signal,
    request.headers,
  );
  const result = request.receive(response, body);
  if (result !== undefined) return result;
  // A damaged edit cannot be used as evidence. Ask once without a base.
  const full = await fetchRead(query, reading, signal);
  const recovered = boardRequest(query, signal).receive(
    full.response,
    full.body,
  );
  if (!recovered) throw unexpectedAnswer(reading);
  return recovered;
}

async function fetchRead(
  query: string,
  reading: string,
  signal: AbortSignal,
  headers?: HeadersInit,
) {
  let response: Response;
  try {
    response = await fetch(`${authenticatedReadEndpoint}?${query}`, {
      signal,
      ...(headers && { headers }),
    });
  } catch (error) {
    // Fetch may reject with AbortError before `signal.aborted` is visible.
    // Leave cancellation intact so the reader can handle its own wait bound.
    if (
      signal.aborted ||
      (error instanceof Error && error.name === "AbortError")
    ) {
      throw error;
    }
    throw new ReadProblem(
      `The local authenticated read could not be reached while reading ${reading}.`,
      undefined,
      "transient",
    );
  }
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const reported = errorAnswer.safeParse(body);
    if (!reported.success) {
      throw new ReadProblem(
        `The local authenticated read answered HTTP ${response.status} while reading ${reading}.`,
      );
    }
    const { error, retryAfterSeconds, recovery } = reported.data;
    // An answer the page no longer waits for teaches it nothing.
    if (retryAfterSeconds !== undefined && !signal.aborted) {
      noteLimit(retryAfterSeconds);
    }
    const resumesAt =
      retryAfterSeconds === undefined ? undefined : standingLimit();
    throw new ReadProblem(
      error,
      resumesAt === undefined ? undefined : { reading, resumesAt },
      recovery,
    );
  }
  return { response, body };
}

// An answer whose shape this dashboard does not understand.
export function unexpectedAnswer(reading: string): ReadProblem {
  return new ReadProblem(
    `The local authenticated read answered in a shape this dashboard does not understand while reading ${reading}.`,
  );
}
