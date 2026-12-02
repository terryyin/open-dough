// Intent's review scope: Whole story, a landed run, or sessions together.
// Each entry keeps its own identity, even when runs and sessions share a key.
import { Fragment } from "react";
import { CompactSelect, type CompactSelectOption } from "./CompactSelect.tsx";
import type { SessionScope } from "./storySessions.ts";
import "./intent-scope-select.css";

const wholeStory = {
  id: "whole-story",
  label: "Whole story",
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
  runs,
  selectedRun,
  chosen,
  onChosen,
  onWholeStory,
  onRun,
}: {
  readonly sessions: readonly SessionScope[];
  readonly runs: readonly { readonly key: string; readonly label: string }[];
  readonly selectedRun: string | undefined;
  readonly chosen: readonly string[];
  readonly onChosen: ((chosen: readonly string[]) => void) | undefined;
  readonly onWholeStory: () => void;
  readonly onRun: (run: string) => void;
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
  const options: readonly CompactSelectOption[] = [
    wholeStory,
    ...runOptions,
    ...sessionOptions,
  ];
  const run = runOptions.find(({ key }) => key === selectedRun);
  const named =
    run === undefined
      ? sessionOptions.filter(({ key }) => chosen.includes(key))
      : [run];
  return (
    <CompactSelect
      name="Review scope"
      options={options}
      value={named[0]?.id ?? wholeStory.id}
      chosen={named.length === 0 ? [wholeStory.id] : named.map(({ id }) => id)}
      current={
        named.length === 0
          ? wholeStory.label
          : named.map(({ id, label }, index) => (
              <Fragment key={id}>
                {index > 0 && ", "}
                {label}
              </Fragment>
            ))
      }
      onCommit={({ id }) => {
        if (id === wholeStory.id) {
          onWholeStory();
          return;
        }
        const run = runOptions.find((option) => option.id === id);
        if (run !== undefined) {
          onRun(run.key);
          return;
        }
        const session = sessionOptions.find((option) => option.id === id);
        if (session !== undefined) {
          onChosen?.(
            chosen.includes(session.key)
              ? chosen.filter((key) => key !== session.key)
              : [...chosen, session.key],
          );
        }
      }}
      rootClassName="intent-scope-select"
      buttonClassName="intent-scope-select-button"
      listClassName="intent-scope-select-list"
    />
  );
}
