// The project's session history: the published session records pruned from
// its trunk, read a page at a time through the local authenticated read
// boundary (`../server/publishedSessionHistoryRead.ts`). A first page names
// nothing and answers the pin it read; a later page names that pin and the
// continuation the earlier page answered. A history the boundary cannot read
// answers unavailable with its reason.
import { z } from "zod";
import {
  authenticatedGet,
  commitSha,
  unexpectedAnswer,
} from "./authenticatedGet.ts";
import {
  publishedSessionsRead,
  readingSessionHistoryOf,
  sessionHistoryValue,
} from "./authenticatedReadRules.ts";
import { publishedSessionRecordSchema } from "./publishedSessionRecord.ts";
import type { PublishedSource } from "./publishedSource.ts";
import { reviewSyncFailureSchema } from "./storyReviewContract.ts";

const sessionHistoryAnswerSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("answered"),
    pin: commitSha,
    sessions: z.array(publishedSessionRecordSchema).readonly(),
    continuation: commitSha.optional(),
    // The last confirmation answered a first page while origin's sync failed.
    syncFailure: reviewSyncFailureSchema.optional(),
  }),
  z.object({ kind: z.literal("unavailable"), reason: z.string().min(1) }),
]);

export type SessionHistoryAnswer = z.infer<typeof sessionHistoryAnswerSchema>;

// The pin and continuation of a later page.
export type SessionHistoryPage = {
  readonly revision: string;
  readonly after: string;
};

export type SessionHistoryReadSource = {
  readonly readPage: (
    source: PublishedSource,
    page: SessionHistoryPage | undefined,
    signal: AbortSignal,
  ) => Promise<SessionHistoryAnswer>;
};

// The boundary query for the first page, or for a later page on its pin.
export const sessionHistoryQuery = (
  source: Pick<PublishedSource, "id">,
  page: SessionHistoryPage | undefined,
) =>
  new URLSearchParams({
    source: source.id,
    [publishedSessionsRead.parameter]: sessionHistoryValue,
    ...page,
  });

export const authenticatedSessionHistoryReads: SessionHistoryReadSource = {
  readPage: async (source, page, signal) => {
    const reading = readingSessionHistoryOf(source);
    const query = sessionHistoryQuery(source, page);
    const parsed = z
      .object({ sessionHistory: sessionHistoryAnswerSchema })
      .safeParse(await authenticatedGet(query.toString(), reading, signal));
    if (!parsed.success) throw unexpectedAnswer(reading);
    return parsed.data.sessionHistory;
  },
};
