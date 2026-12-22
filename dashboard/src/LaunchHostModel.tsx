// A launch dialog's Host and Model, one row when it has room and stacked in
// that reading order when it does not. Changing the host returns the model to
// the host's own setting. A host with a model catalog offers its transient
// native choices.

import { cloudName, cloudTakesSettings } from "./cloudStory.ts";
import type { CloudSelection } from "./LaunchDialogProps.ts";
import { LaunchReasoningEffort } from "./LaunchReasoningEffort.tsx";
import type { LaunchHostOptions } from "./launchHostOptions.ts";
import { hostName, launchHosts } from "./sessionCapabilities.ts";
import { hostDescription, type HostDescription } from "./hostDescription.ts";
import { type AgentLaunchRequest, type LaunchModel } from "./agentLaunch.ts";

type LaunchCatalog = {
  options?: LaunchHostOptions;
  error?: string;
  retry: () => void;
};

function modelFeedback(
  model: LaunchModel,
  modelCatalog: NonNullable<HostDescription["modelCatalog"]>,
  { options, error }: LaunchCatalog,
  inCloud: boolean,
): string {
  if (error !== undefined)
    return inCloud
      ? "Local Codex choices could not be read. Retry or use Cloud defaults."
      : error;
  if (options === undefined) return modelCatalog.reading;
  if (model === "")
    return inCloud
      ? "Codex Cloud chooses the model."
      : modelCatalog.defaultNote;
  const item = options.models.find((item) => item.model === model);
  if (item === undefined)
    return inCloud
      ? "This model is unavailable in local Codex. Choose another model or use the Cloud default."
      : modelCatalog.unavailable;
  return [item.description, modelCatalog.chosenNote]
    .filter((part) => part !== undefined && part !== "")
    .join(" ");
}

export function LaunchHostModel({
  id,
  host,
  onHost,
  model,
  onModel,
  catalog,
  effort,
  onEffort,
  inCloud = false,
  // Feedback maintenance keeps Codex-only effort until that story lands.
  effortHosts = launchHosts,
}: {
  readonly catalog: LaunchCatalog;
  readonly effort: string;
  readonly onEffort: (effort: string) => void;
  readonly effortHosts?: readonly AgentLaunchRequest["host"][];
  readonly id: string;
  readonly host: AgentLaunchRequest["host"];
  readonly inCloud?: boolean;
  // Absent when the host is fixed.
  readonly onHost: ((host: AgentLaunchRequest["host"]) => void) | undefined;
  readonly model: LaunchModel;
  readonly onModel: (model: LaunchModel) => void;
}) {
  const modelCatalog = hostDescription(host).modelCatalog;
  const showEffort = effortHosts.includes(host);
  return (
    <div className="launch-dialog-row">
      {!inCloud && (
        <div className="launch-dialog-field">
          <label htmlFor={`${id}-host`}>Host</label>
          <select
            id={`${id}-host`}
            className="frame-input"
            value={host}
            disabled={onHost === undefined}
            onChange={(event) => {
              onHost?.(event.target.value as AgentLaunchRequest["host"]);
              onModel("");
              onEffort("");
            }}
          >
            {launchHosts.map((choice) => (
              <option key={choice} value={choice}>
                {hostName(choice)}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="launch-dialog-field">
        <label htmlFor={`${id}-model`}>Model</label>
        <select
          id={`${id}-model`}
          className="frame-input"
          value={model}
          aria-describedby={
            modelCatalog === undefined ? undefined : `${id}-model-feedback`
          }
          onChange={(event) => {
            onModel(event.target.value);
          }}
        >
          <option value="">
            {inCloud
              ? "Use Cloud default"
              : (modelCatalog?.defaultLabel ??
                `Default (your ${hostName(host)} setting)`)}
          </option>
          {modelCatalog !== undefined &&
            model !== "" &&
            !catalog.options?.models.some((item) => item.model === model) && (
              <option value={model}>{model} (unavailable)</option>
            )}
          {modelCatalog !== undefined &&
            catalog.options?.models.map((item) => (
              <option key={item.model} value={item.model}>
                {item.name}
              </option>
            ))}
          {Object.entries(hostDescription(host).models).map(
            ([alias, { name }]) => (
              <option key={alias} value={alias}>
                {name}
              </option>
            ),
          )}
        </select>
        {modelCatalog !== undefined && (
          <div id={`${id}-model-feedback`} className="quiet" aria-live="polite">
            <p>{modelFeedback(model, modelCatalog, catalog, inCloud)}</p>
            {catalog.error && (
              <button
                type="button"
                className="frame-button"
                onClick={catalog.retry}
              >
                Retry model choices
              </button>
            )}
          </div>
        )}
      </div>
      {showEffort && (
        <LaunchReasoningEffort
          id={id}
          host={host}
          model={model}
          effort={effort}
          onEffort={onEffort}
          options={catalog.options}
          error={catalog.error}
          inCloud={inCloud}
        />
      )}
    </div>
  );
}

export function CloudChoice({
  host,
  selected,
  select,
  restricted,
}: CloudSelection & {
  readonly host: AgentLaunchRequest["host"];
  readonly restricted: boolean;
}) {
  return (
    <label>
      <input
        type="checkbox"
        checked={selected}
        disabled={restricted && !selected}
        onChange={(event) => {
          select(event.target.checked);
        }}
      />{" "}
      Run in {cloudName(host)}
      {restricted && (
        <span className="quiet">
          {" "}
          {cloudTakesSettings(host)
            ? "(requires standard session and workflow options, with no images)"
            : "(requires default settings and no images)"}
        </span>
      )}
    </label>
  );
}
