import { shortSha } from "./baseCiWording.ts";
import {
  buildDateWords,
  gapReasonWords,
  landingWords,
  pointLandingsWords,
  pointTimeWords,
  standsForWords,
  type HistoryWords,
} from "./ciHistoryWords.ts";
import { HistoryRunAttempt } from "./HistoryRunAttempt.tsx";
import type {
  LandedCiGap,
  MeasuredEntry,
  MeasuredPoint,
} from "./landedCiHistory.ts";

// Words with each revision set as code.
function Words({ words }: { readonly words: HistoryWords }) {
  return (
    <>
      {words.map((part, index) =>
        typeof part === "string" ? (
          part
        ) : (
          <code key={index}>{shortSha(part.revision)}</code>
        ),
      )}
    </>
  );
}

// One measured build in words: "Nov 5 · 6 min 5 s · exact revision a1b2c3d
// (SEED-9#e) · reused equivalent a1b2c3d for b2c3d4e (SEED-9#r1) · Run 41 ·
// attempt 1", the run attempt linked to its run.
function BuildEvidence({ point }: { readonly point: MeasuredPoint }) {
  return (
    <li>
      <time dateTime={point.startedAt}>{buildDateWords(point.startedAt)}</time>
      {` · ${pointTimeWords(point)} · `}
      <Words words={pointLandingsWords(point)} />
      <HistoryRunAttempt run={point} />
    </li>
  );
}

// One landing with no measurement in words: "Nov 9 · Pending · CI queued or
// running · landed revision b2c3d4e · Run 42 · attempt 1", "Nov 9 · Failed ·
// exact revision e5f6a7b (SEED-9#g) · Run 45 · attempt 1", or "Nov 9 · CI
// proof expired · reused equivalent a1b2c3d for b2c3d4e (SEED-9#r1) · Run 41
// · attempt 1", the run attempt it names linked to its run.
function GapEvidence({ gap }: { readonly gap: LandedCiGap }) {
  const build = gap.reason === "pending" ? undefined : gap.build;
  return (
    <li>
      <time dateTime={gap.receivedAt}>{buildDateWords(gap.receivedAt)}</time>
      {` · ${gapReasonWords(gap)} · `}
      {build === undefined ? (
        <>
          {"landed revision "}
          <Words words={landingWords(gap)} />
          {gap.reason === "pending" && <HistoryRunAttempt run={gap} />}
        </>
      ) : (
        <>
          <Words
            words={standsForWords(build.provenance, build.revision, [gap])}
          />
          <HistoryRunAttempt run={build} />
        </>
      )}
    </li>
  );
}

export function CiHistoryEntryEvidence({
  entry,
}: {
  readonly entry: MeasuredEntry;
}) {
  return entry.kind === "point" ? (
    <BuildEvidence point={entry} />
  ) : (
    <GapEvidence gap={entry} />
  );
}
