// Intent's review scope, the whole story or any of its sessions together,
// chosen from a compact dropdown (./CompactSelect.tsx) whose closed combobox
// names every chosen session, oldest first. An ad hoc session shows its title
// after an "Ad hoc" icon. Whole story clears the choice; a session toggles
// its own key, so options that read alike still choose their own session.
import { Fragment } from "react";
import { CompactSelect, type CompactSelectOption } from "./CompactSelect.tsx";
import type { SessionScope } from "./storySessions.ts";
import "./intent-scope-select.css";

const wholeStory: CompactSelectOption = {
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
  chosen,
  onChosen,
}: {
  readonly sessions: readonly SessionScope[];
  readonly chosen: readonly string[];
  readonly onChosen: (chosen: readonly string[]) => void;
}) {
  const options: readonly CompactSelectOption[] = [
    wholeStory,
    ...sessions.map(({ key, label, adHoc }) => ({
      id: key,
      label: adHoc ? adHocLabel(label) : label,
    })),
  ];
  const named = options.filter(({ id }) => chosen.includes(id));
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
        onChosen(
          id === wholeStory.id
            ? []
            : chosen.includes(id)
              ? chosen.filter((key) => key !== id)
              : [...chosen, id],
        );
      }}
      rootClassName="intent-scope-select"
      buttonClassName="intent-scope-select-button"
      listClassName="intent-scope-select-list"
    />
  );
}
