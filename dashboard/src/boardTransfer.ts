import { z } from "zod";
import { commitShaPattern } from "./authenticatedReadRules.ts";
import { publishedSessionRecordSchema } from "./publishedSessionRecord.ts";

// The source, path (including every requested file), branch and head stay
// in scope. Only the trunk pin and how recently to verify it may vary.
export function boardAnswerKey(query: string | URLSearchParams): string {
  const params = new URLSearchParams(query);
  params.delete("revision");
  params.delete("fresh");
  return params.toString();
}

export const boardBase = "board-base";
export const boardContent = "board-content";

export const boardContentId = z.hash("sha256");
const revision = z.string().regex(commitShaPattern);

export const unchangedBoardAnswer = z.strictObject({
  base: boardContentId,
  revision,
  askedAt: z.iso.datetime().optional(),
  unrecorded: z.literal(true).optional(),
});

// Each run is [offset, length] in the held listing. New or edited
// records travel in full at their position in the new listing.
export const publishedSessionChanges = z.strictObject({
  base: boardContentId,
  revision,
  count: z.int().nonnegative(),
  order: z.array(
    z.union([
      z.tuple([z.int().nonnegative(), z.int().positive()]),
      publishedSessionRecordSchema,
    ]),
  ),
});

export type UnchangedBoardAnswer = z.infer<typeof unchangedBoardAnswer>;
export type PublishedSessionChanges = z.infer<typeof publishedSessionChanges>;
