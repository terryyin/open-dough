// The ranges of sessions chosen together, which have no build of their own,
// in the selected story's CI comparison (`./IntentCiComparison.tsx`): each by
// its session with the revisions CI measures, choosing the one measured.

import { shortRevision } from "./publishedWork.ts";
import type { SelectedComparisonEvidence } from "./intentCiEvidenceModel.ts";
import { ComparisonChoices } from "./StoryReviewComparison.tsx";
import { publishedRangeWords } from "./StoryReviewSessionRuns.tsx";

export function IntentCiChosenRanges({
  combined: { ranges, chosen, onChoose },
}: {
  readonly combined: NonNullable<SelectedComparisonEvidence["combined"]>;
}) {
  return (
    <ComparisonChoices
      label="Chosen ranges"
      choices={ranges.map(({ session, position, of, range }, index) => ({
        key: String(index),
        label: (
          <>
            {session}
            {of > 1 && ` · ${publishedRangeWords(position, of)}`}{" "}
            <code>{shortRevision(range.start)}</code> →{" "}
            <code>{shortRevision(range.end)}</code>
          </>
        ),
      }))}
      shown={chosen === undefined ? undefined : String(chosen)}
      onChoose={(key) => {
        onChoose(Number(key));
      }}
    />
  );
}
