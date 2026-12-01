// The measured Project Intent history beside its independently read judgment
// and Proof. Builds and evidence reads the chart's observation on disclosure.
import { IntentCiPriorBuildReference } from "./IntentCiPriorBuildReference.tsx";
import { ProjectCiHistoryDisclosure } from "./ProjectCiHistoryDisclosure.tsx";
import { landedHistorySeries } from "./landedCiHistorySeries.ts";
import { useId, useState } from "react";
import {
  measureHistoryChartLabelWords,
  measureHistoryTitleWords,
  readingMeasureHistoryWords,
} from "./ciHistoryMeasureCapability.ts";
import {
  buildDateWords,
  measuredBuildsWords,
  pointTimeWords,
} from "./ciHistoryWords.ts";
import { HistoryChart } from "./HistoryChart.tsx";
import { intentCiHistorySourceKey } from "./intentCiHistorySourceKey.ts";
import { isPoint, type LandedCiPoint } from "./landedCiHistory.ts";
import { ProjectCiHistoryEntryDetails } from "./ProjectCiHistoryEntryDetails.tsx";
import type { PublishedSource } from "./publishedSource.ts";
import type { HistoryReading } from "./useIntentCiHistory.ts";
import "./intent-ci-history.css";

// How many builds are measured, and from the first one's date to the last's.
function Extent({ points }: { readonly points: readonly LandedCiPoint[] }) {
  const dated = [...points].sort(
    (a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt),
  );
  const first = dated[0];
  const last = dated.at(-1);
  if (first === undefined || last === undefined) return null;
  const from = buildDateWords(first.startedAt);
  const to = buildDateWords(last.startedAt);
  return (
    <>
      {`${measuredBuildsWords(points.length)} · `}
      <time dateTime={first.startedAt}>{from}</time>
      {to !== from && (
        <>
          –<time dateTime={last.startedAt}>{to}</time>
        </>
      )}
    </>
  );
}

export function IntentCiHistory({
  history,
}: {
  readonly history: HistoryReading;
}) {
  const heading = useId();
  const { source, shown, failed } = history;
  const scope = JSON.stringify([
    intentCiHistorySourceKey(source),
    shown?.observation,
  ]);
  const [selection, select] = useState<{
    readonly scope: string;
    readonly entry?: { readonly key: string; readonly source: PublishedSource };
  }>({ scope });
  if (selection.scope !== scope) select({ scope });
  const chosen = selection.scope === scope ? selection.entry : undefined;
  const entries = shown?.entries ?? [];
  const points = entries.filter(isPoint);
  const latest = points.at(-1);
  return (
    <section className="intent-ci-history" aria-labelledby={heading}>
      <h4 className="intent-ci-history-head">
        <span id={heading}>{measureHistoryTitleWords}</span>
        {latest !== undefined && (
          <>
            {" "}
            <span className="intent-ci-history-extent">
              <Extent points={points} />
            </span>
          </>
        )}
      </h4>
      {shown === undefined ? (
        <p className="intent-ci-history-note">
          {failed ?? readingMeasureHistoryWords}
        </p>
      ) : (
        <>
          {latest === undefined ? (
            <p className="intent-ci-history-note">
              No dashboard-recorded landings have been measured yet.
            </p>
          ) : (
            <>
              <p className="intent-ci-history-note">
                Collected from dashboard-recorded landings
              </p>
              <dl className="intent-ci-history-latest">
                <dt>Latest measured build</dt>
                <dd>{pointTimeWords(latest)}</dd>
              </dl>
              <HistoryChart
                series={landedHistorySeries(entries, {
                  label: measureHistoryChartLabelWords,
                  averageMs: shown.reference?.averageMs,
                })}
                chosenKey={chosen?.key}
                onChoose={(key) => {
                  if (chosen?.key !== key)
                    select({ scope, entry: { key, source } });
                }}
              />
              {chosen !== undefined && (
                <ProjectCiHistoryEntryDetails
                  key={chosen.key}
                  entryKey={chosen.key}
                  observation={shown.observation}
                  source={chosen.source}
                />
              )}
            </>
          )}
          {shown.reference !== undefined && (
            <IntentCiPriorBuildReference reference={shown.reference} />
          )}
          {entries.length > 0 && (
            <ProjectCiHistoryDisclosure
              source={source}
              observation={shown.observation}
            />
          )}
        </>
      )}
      {shown !== undefined && failed !== undefined && (
        <p className="intent-ci-history-note">{failed}</p>
      )}
    </section>
  );
}
