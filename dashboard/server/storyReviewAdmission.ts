// Admit files only from their named story comparison or recorded session pair.

import { knownSource } from "./sessionAdmission.ts";
import {
  admitHistoricalReviewedFile,
  belongsOnPublishedStory,
  type AdmittedReviewedFile,
} from "./storyReviewHistoricalFileAdmission.ts";
import type { ReviewedFileInput } from "./storyReviewInput.ts";
import { admitChosenSessionsFile } from "./publishedSessionsCombined.ts";
import { admitRecoveredSessionFile } from "./publishedSessionHistoricalReview.ts";
import { reviewRepositoryPath } from "./reviewRepository.ts";
import { RefusedRequest } from "./localOrigin.ts";
import { requirePublishedHead } from "./storyReviewPublishedAdmission.ts";

// Admit the read file against its subject's comparison: a story's
// published completion, landed run, or published or recovered session.
export async function admitReviewedFile(
  input: ReviewedFileInput,
  signal: AbortSignal,
): Promise<AdmittedReviewedFile> {
  if ("recovered" in input.read)
    return admitRecoveredSessionFile(input.read, signal);
  if ("published" in input) {
    const { subject, ...file } = input.read;
    return admitChosenSessionsFile(
      input.published,
      subject,
      file,
      input.now,
      signal,
      subject.identity,
    );
  }
  const { subject, reference, completion, publishedHead, ...file } = input.read;
  const { identity } = subject;
  const source = knownSource(subject.source);
  if (publishedHead !== undefined) {
    if (reference !== undefined || completion !== undefined)
      throw new RefusedRequest(
        400,
        "The file names multiple review comparisons.",
      );
    const review = await requirePublishedHead(
      source,
      identity,
      publishedHead,
      signal,
    );
    if (!belongsOnPublishedStory(review, file))
      throw new RefusedRequest(
        409,
        "The file or comparison does not belong to this published head.",
      );
    return { repository: reviewRepositoryPath(source), ...file };
  }
  if (completion !== undefined)
    return admitHistoricalReviewedFile(
      {
        source,
        identity,
        completion,
        ...file,
      },
      signal,
    );
  if (reference !== undefined)
    return admitHistoricalReviewedFile(
      {
        source,
        identity,
        reference,
        ...file,
      },
      signal,
    );
  throw new RefusedRequest(400, "The file must name a published comparison.");
}
