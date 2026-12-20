import type { CataloguedDoneRecord } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-done-catalog.mjs";
import type { MachineSessions } from "./agentLaunches.ts";
import { CiFollowUpCard } from "./CiFollowUpViews.tsx";
import type { CiFollowUpAnswer } from "./ciFollowUp.ts";
import { readingDoneStory, type DoneDetail } from "./doneDetails.ts";
import { unreadableDoneRecord } from "./doneRecord.ts";
import { DoneStoryCard } from "./DoneStoryCard.tsx";
import { pairedPublished, reviewableSessions } from "./recentlyDoneListing.ts";
import type { Listed } from "./recentlyDoneView.ts";
import { StoryReviewPartial } from "./StoryReviewStateAction.tsx";
import type { StoryReviewStates } from "./storyReviewStates.ts";

// What an entry's story card says until its record is read.
function unreadWords(
  detail: DoneDetail,
  file: string,
): { readonly words: string; readonly gap: boolean } | undefined {
  switch (detail.status) {
    case "read":
      return undefined;
    case "reading":
      return { words: readingDoneStory, gap: false };
    case "failed":
      return { words: "This done story could not be read.", gap: true };
    case "unreadable":
      return { words: unreadableDoneRecord(file, detail.problem), gap: true };
  }
}

export function ListedEntry({
  each,
  detailOf,
  sourceId,
  project,
  launches,
  selectedIdentity,
  onSelect,
  ciFollowUps,
  reviewStates,
}: {
  readonly ciFollowUps: CiFollowUpAnswer | undefined;
  readonly reviewStates: StoryReviewStates;
  readonly each: Listed;
  readonly detailOf: (record: CataloguedDoneRecord) => DoneDetail;
  readonly sourceId: string;
  readonly project: string;
  readonly launches: MachineSessions;
  readonly selectedIdentity: string | undefined;
  readonly onSelect: (identity: string) => void;
}) {
  const { record, sessions, followUps, awaitsSessions } = each;
  const { publishedOf, publishedOnly } = pairedPublished(each);
  const detail = detailOf(record);
  return (
    <DoneStoryCard
      identity={record.identity}
      completedAt={record.completedAt}
      story={detail.status === "read" ? detail.story : undefined}
      said={unreadWords(detail, record.fileName)}
      sessions={sessions}
      followUps={followUps}
      awaitsSessions={awaitsSessions}
      publishedOf={publishedOf}
      publishedOnly={publishedOnly}
      project={project}
      sourceId={sourceId}
      launches={launches}
      selected={selectedIdentity === record.identity}
      onSelect={onSelect}
      ciFollowUp={
        <CiFollowUpCard
          answer={ciFollowUps}
          identity={record.identity}
          project={sourceId}
        />
      }
      reviewState={
        awaitsSessions ? undefined : (
          <StoryReviewPartial
            identity={record.identity}
            sessions={reviewableSessions(each)}
            states={reviewStates}
          />
        )
      }
    />
  );
}
