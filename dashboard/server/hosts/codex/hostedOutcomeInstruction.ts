import { randomUUID } from "node:crypto";
import { hostedOutcomeRef } from "../../../../Distribution/src/skills/dough-execute-plan/scripts/hosted-outcome-receipt.mjs";
import type { PublishedSource } from "../../../src/publishedSource.ts";
import { recordTextAt } from "../../localPinnedRecords.ts";
import type { StoryInput } from "./input.ts";

const skills = ".agents/skills";
const writer = `${skills}/dough-execute-plan/scripts/hosted-outcome-publication.mjs`;
const guidance = `${skills}/dough-land/references/hosted-outcome.md`;

export async function hostedRefinementOutcome(
  source: PublishedSource,
  request: StoryInput,
  signal: AbortSignal,
) {
  if (request.workflow !== "refinement" || !request.cloudRevision) return;
  const revision = request.cloudRevision;
  try {
    await Promise.all(
      [writer, guidance].map((path) =>
        recordTextAt(source, revision, path, signal),
      ),
    );
  } catch {
    // Older published installations can still start without a receipt writer.
    signal.throwIfAborted();
    return;
  }
  const reference = randomUUID();
  const context = {
    project: source.repository.toLowerCase(),
    story: request.identity,
    workflow: request.workflow,
    launch: reference,
  };
  return {
    reference,
    instruction: [
      `I authorize one terminal receipt for this launch on origin's ${hostedOutcomeRef}.`,
      `Follow ${guidance} for the final operation. Use this hosted outcome context.`,
      JSON.stringify(context),
    ].join("\n"),
  };
}
