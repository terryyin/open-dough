import type { AgentLaunchRequest } from "./agentLaunch.ts";
import type { LaunchHostOptions } from "./launchHostOptions.ts";
import { effortBlocked, launchEfforts } from "./launchEffort.ts";
import { hostName } from "./sessionCapabilities.ts";
import { hostDescription } from "./hostDescription.ts";

export function LaunchReasoningEffort({
  id,
  host,
  model,
  effort,
  onEffort,
  options,
  error,
  inCloud,
}: {
  readonly id: string;
  readonly host: AgentLaunchRequest["host"];
  readonly model: string;
  readonly effort: string;
  readonly onEffort: (effort: string) => void;
  readonly options: LaunchHostOptions | undefined;
  readonly error: string | undefined;
  readonly inCloud: boolean;
}) {
  const description = hostDescription(host);
  const fixed = description.efforts;
  // Claude Code offers only its fixed list. GraphBuild keeps an empty choice
  // for its own setting and offers that same list for every catalog model.
  if (fixed !== undefined && description.modelCatalog === undefined)
    return (
      <FixedReasoningEffort
        id={id}
        host={host}
        effort={effort}
        onEffort={onEffort}
        efforts={fixed}
      />
    );
  const listed = launchEfforts(options, model);
  const efforts =
    host === "cursor" && fixed !== undefined
      ? fixed.map((level) => ({ effort: level, description: "" }))
      : listed.efforts;
  const known = host === "cursor" && fixed !== undefined ? true : listed.known;
  const blocked = effortBlocked(options, model, effort, host);
  const hasEmptyEffort = efforts.some((item) => item.effort === "");
  const setting = inCloud
    ? "the Cloud default"
    : host === "cursor"
      ? `your ${hostName("cursor")} setting`
      : "the Codex setting";
  const emptyLabel = inCloud
    ? "Use Cloud default"
    : host === "cursor"
      ? `Use your ${hostName("cursor")} setting`
      : "Use Codex setting";
  const chosen = efforts.find((item) => item.effort === effort);
  let feedback: string | undefined;
  if (blocked) {
    const unavailable = inCloud
      ? "Local Codex does not offer this reasoning effort for the selected model."
      : "This reasoning effort cannot be verified for this model.";
    feedback = `${unavailable} Choose a supported effort or use ${setting}.`;
  } else if (inCloud) {
    feedback =
      effort === ""
        ? "Codex Cloud chooses the reasoning effort."
        : chosen?.description;
  } else if (error !== undefined) {
    feedback = error;
  } else if (host === "cursor") {
    feedback =
      effort === ""
        ? `${hostName("cursor")} uses its configured reasoning effort for this session.`
        : `${effort} applies to this session only.`;
  } else if (options === undefined) {
    feedback = `Reading ${hostName(host)} reasoning efforts… You can use ${setting}.`;
  } else if (effort === "") {
    feedback =
      "Codex resolves its configured reasoning effort in the launch workspace.";
  } else {
    feedback = known
      ? chosen?.description
      : `${hostName(host)} resolves the configured model in the launch workspace. This explicit effort will be verified there before initial input.`;
  }
  return (
    <div className="launch-dialog-field">
      <label htmlFor={`${id}-effort`}>Reasoning effort</label>
      <select
        id={`${id}-effort`}
        className="frame-input"
        value={effort}
        aria-describedby={`${id}-effort-feedback`}
        aria-invalid={blocked || undefined}
        onChange={(event) => {
          onEffort(event.target.value);
        }}
      >
        {!hasEmptyEffort && <option value="">{emptyLabel}</option>}
        {effort !== "" && chosen === undefined && (
          <option value={effort}>{effort} (unavailable)</option>
        )}
        {efforts.map((item) => (
          <option
            key={item.effort === "" ? "listed" : item.effort}
            value={item.effort}
          >
            {item.effort === ""
              ? item.description
              : item.description === ""
                ? item.effort
                : `${item.effort} — ${item.description}`}
          </option>
        ))}
      </select>
      <p id={`${id}-effort-feedback`} className="quiet" aria-live="polite">
        {feedback}
      </p>
    </div>
  );
}

// A host's fixed efforts, offered whatever the model: the host itself drops
// an effort a model does not take. The dialog opens on the host's default, so
// no choice leaves the effort to the host's own settings.
function FixedReasoningEffort({
  id,
  host,
  effort,
  onEffort,
  efforts,
}: {
  readonly id: string;
  readonly host: AgentLaunchRequest["host"];
  readonly effort: string;
  readonly onEffort: (effort: string) => void;
  readonly efforts: readonly string[];
}) {
  const { defaultEffort, effortCosts = {} } = hostDescription(host);
  const named = (item: string) => {
    const note =
      item === defaultEffort ? "Open Dough default" : effortCosts[item];
    return note === undefined ? item : `${item} (${note})`;
  };
  return (
    <div className="launch-dialog-field">
      <label htmlFor={`${id}-effort`}>Reasoning effort</label>
      <select
        id={`${id}-effort`}
        className="frame-input"
        value={effort}
        aria-describedby={`${id}-effort-feedback`}
        onChange={(event) => {
          onEffort(event.target.value);
        }}
      >
        {efforts.map((item) => (
          <option key={item} value={item}>
            {named(item)}
          </option>
        ))}
      </select>
      <p id={`${id}-effort-feedback`} className="quiet" aria-live="polite">
        {`${named(effort)} applies to this session only.`}
      </p>
    </div>
  );
}
