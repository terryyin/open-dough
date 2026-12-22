// Intent's review scope: Whole story, sessions, landed runs and published ranges.
// Each entry keeps its own identity, even when runs and sessions share a key.
// While the story's sessions are being read, an entry that cannot be chosen
// says so after the ones already listed, and names a chosen session not listed
// yet.
import { CompactSelect, type CompactSelectOption } from "./CompactSelect.tsx";
import {
  publishedRangeKeys,
  publishedRangeWords,
} from "./publishedSessionRanges.ts";
import { readingSessions } from "./readingSessions.ts";
import type { SessionScope } from "./storySessions.ts";
import "./intent-scope-select.css";

const wholeStory = {
  id: "whole-story",
  label: "Whole story",
};
const readingOption = {
  id: "reading-sessions",
  label: readingSessions,
  disabled: true,
};
const includeMergedOption = {
  id: "include-merged",
  label: "Include merged changes",
};

function adHocLabel(title: string) {
  return (
    <>
      <span className="intent-scope-ad-hoc" role="img" aria-label="Ad hoc" />{" "}
      {title}
    </>
  );
}

export function IntentScopeSelect({
  sessions,
  sessionsReading,
  runs,
  ranges,
  chosenRun,
  chosen,
  onChosen,
  onWholeStory,
  onRun,
  mergedChanges,
}: {
  readonly sessions: readonly SessionScope[];
  readonly sessionsReading: boolean;
  readonly runs: readonly { readonly key: string; readonly label: string }[];
  readonly ranges: number;
  readonly chosenRun: string | undefined;
  readonly chosen: readonly string[];
  readonly onChosen: ((chosen: readonly string[]) => void) | undefined;
  readonly onWholeStory: () => void;
  readonly onRun: (run: string) => void;
  readonly mergedChanges:
    | {
        readonly included: boolean;
        readonly disabled: boolean;
        readonly onInclude: (included: boolean) => void;
      }
    | undefined;
}) {
  const runOptions = runs.map(({ key, label }) => ({
    id: `run:${encodeURIComponent(key)}`,
    label,
    key,
  }));
  const sessionOptions = sessions.map(({ key, label, adHoc }) => ({
    id: `session:${encodeURIComponent(key)}`,
    label: adHoc ? adHocLabel(label) : label,
    key,
  }));
  const rangeOptions = publishedRangeKeys(ranges).map((key, index) => ({
    id: `range:${key}`,
    label: publishedRangeWords(index + 1, ranges),
    key,
  }));
  const options: readonly CompactSelectOption[] = [
    wholeStory,
    ...runOptions,
    ...sessionOptions,
    ...(sessionsReading ? [readingOption] : []),
    ...rangeOptions,
    ...(mergedChanges === undefined
      ? []
      : [{ ...includeMergedOption, disabled: mergedChanges.disabled }]),
  ];
  const comparisons = [...runOptions, ...rangeOptions];
  const comparison = comparisons.find(({ key }) => key === chosenRun);
  const chosenSessions = comparison === undefined ? chosen : [];
  const listed = sessionOptions.filter(({ key }) =>
    chosenSessions.includes(key),
  );
  const named: readonly CompactSelectOption[] =
    comparison !== undefined
      ? [comparison]
      : sessionsReading && listed.length < chosenSessions.length
        ? [...listed, readingOption]
        : listed;
  return (
    <CompactSelect
      name="Review scope"
      options={options}
      value={named[0]?.id ?? wholeStory.id}
      chosen={[
        ...(named.length === 0 ? [wholeStory.id] : named.map(({ id }) => id)),
        ...(mergedChanges?.included ? [includeMergedOption.id] : []),
      ]}
      current={
        named.length > 1
          ? "Multiple selected"
          : (named[0]?.label ?? wholeStory.label)
      }
      onCommit={({ id }) => {
        if (id === wholeStory.id) {
          onWholeStory();
          return;
        }
        if (id === includeMergedOption.id && mergedChanges !== undefined) {
          mergedChanges.onInclude(!mergedChanges.included);
          return;
        }
        const pickedComparison = comparisons.find((option) => option.id === id);
        if (pickedComparison !== undefined) {
          onRun(pickedComparison.key);
          return;
        }
        const session = sessionOptions.find((option) => option.id === id);
        if (session !== undefined) {
          onChosen?.(
            chosenSessions.includes(session.key)
              ? chosenSessions.filter((key) => key !== session.key)
              : [...chosenSessions, session.key],
          );
        }
      }}
      rootClassName="intent-scope-select"
      buttonClassName="intent-scope-select-button"
      listClassName="intent-scope-select-list"
    />
  );
}
