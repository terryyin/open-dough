// Whether a launch's accepted publication is in the history of the
// verified revision shown by the Board. The shared Board check already
// fetched that revision and its history into the bare Review repository.

import { checkAncestry } from "./gitRunner.ts";
import {
  hasLocalRecordRevision,
  localRecordGitCall,
  PinnedRecordFailure,
} from "./localPinnedRecords.ts";
import type { PinnedTexts } from "./pinnedTexts.ts";
import { answered, type Outcome } from "./readOutcome.ts";
import { refused, type RefusedParameters } from "./refusedParameters.ts";
import { commitShaPattern } from "../src/authenticatedReadRules.ts";
import type { PublishedSource } from "../src/publishedSource.ts";

// Existing revision-reuse proofs still import this value for their typeof.
export { comparisonViaGh } from "./commitsBetween.ts";

export type ContainmentRead = {
  readonly kind: "containment-at";
  // The revision shown.
  readonly revision: string;
  // The accepted publication's revision.
  readonly accepted: string;
};

const named = ["source", "revision", "contains"];

// A containment read names exactly one shown and one accepted commit id.
export function parseContainmentRead(
  params: URLSearchParams,
): ContainmentRead | RefusedParameters {
  const keys = [...params.keys()];
  if (
    keys.length !== named.length ||
    !named.every((key) => keys.includes(key))
  ) {
    return refused(
      "A containment read names only the revision shown and the accepted revision.",
    );
  }
  const revision = params.get("revision") ?? "";
  const accepted = params.get("contains") ?? "";
  if (!commitShaPattern.test(revision) || !commitShaPattern.test(accepted)) {
    return refused("A containment read names only full commit shas.");
  }
  return { kind: "containment-at", revision, accepted };
}

export async function performContainmentRead(
  pinned: PinnedTexts,
  source: PublishedSource,
  { revision, accepted }: ContainmentRead,
  signal: AbortSignal,
): Promise<Outcome> {
  if (!pinned.wasVerifiedByRef(source, revision))
    return {
      kind: "refused",
      status: 409,
      message: "That shown revision was not verified by this read boundary.",
    };
  if (!(await hasLocalRecordRevision(source, revision, signal)))
    throw new PinnedRecordFailure("unavailable");
  if (!(await hasLocalRecordRevision(source, accepted, signal)))
    return answered({ revision, accepted, contained: false });

  try {
    const contained = await checkAncestry(
      accepted,
      revision,
      localRecordGitCall(source, signal),
    );
    return answered({ revision, accepted, contained });
  } catch {
    signal.throwIfAborted();
    throw new PinnedRecordFailure("unavailable");
  }
}
