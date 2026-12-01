// The combined review of a published session chosen with the sessions
// `together`, for the combined-session specs
// (../review/published-session-combined.spec.ts,
// ../review/published-session-combined-history-order.spec.ts).
import { expect } from "vitest";
import { read, readFile } from "./publishedSessionCase.ts";

type ChosenSessions = Parameters<typeof read>[0] & {
  readonly together: string[];
};

// The combined review, and its printed diff of `path`.
export async function combinedReview(sessions: ChosenSessions, path: string) {
  const { together } = sessions;
  const review = await read(sessions, { together });
  const { baseline, tree } = review as { baseline: string; tree: string };
  const diff = await readFile(sessions, { together, baseline, tree, path });
  return { review, printed: (diff as { printed: string }).printed };
}

// Matches a review's files naming exactly `names`.
export const changedPaths = (...names: string[]) =>
  names.map((path) => expect.objectContaining({ path }) as unknown);
