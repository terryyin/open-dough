// Each new dialog opens on the host's default effort, when it names one, and
// otherwise delegates settings until explicitly selected. Host or project
// changes reset both; catalog replies constrain choices without replacing them.
import { useEffect, useState } from "react";
import type { AgentLaunchRequest, LaunchModel } from "./agentLaunch.ts";
import type { LaunchHostOptions } from "./launchHostOptions.ts";
import type { ReadLaunchHostOptions } from "./launchHostOptionsClient.ts";
import { useLaunchHostOptions } from "./useLaunchHostOptions.ts";
import { effortBlocked } from "./launchEffort.ts";
import { hostDescription, launchHosts } from "./hostDescription.ts";

export function useLaunchSettings(
  readOptions: ReadLaunchHostOptions,
  sourceId: string,
  host: AgentLaunchRequest["host"],
  projectContext: boolean,
  inCloud: boolean,
) {
  const [local, setLocal] = useState(() => defaultSettings(host));
  const [cloud, setCloud] = useState(cloudDefaults);
  useEffect(() => {
    setLocal(defaultSettings(host));
    setCloud(cloudDefaults);
  }, [sourceId, host]);
  const { model, effort } = inCloud ? cloud : local;
  const setSettings = inCloud ? setCloud : setLocal;
  const catalog = useLaunchHostOptions(
    readOptions,
    sourceId,
    host,
    projectContext,
  );
  const settingsBlocked = launchSettingsBlocked(
    host,
    model,
    effort,
    catalog.options,
  );
  // The host's own default effort is nobody's choice.
  const defaults = defaultSettings(host);
  const customLocally =
    local.model !== "" ||
    (local.effort !== "" && local.effort !== defaults.effort);
  return {
    model,
    setModel: (model: LaunchModel) => {
      setSettings((previous) => ({ ...previous, model }));
    },
    effort,
    setEffort: (effort: string) => {
      setSettings((previous) => ({ ...previous, effort }));
    },
    catalog,
    settingsBlocked,
    customLocally,
  };
}

// A cloud runs on its own defaults until a setting is chosen for it.
const cloudDefaults = { model: "", effort: "" };

function defaultSettings(host: AgentLaunchRequest["host"]) {
  return { model: "", effort: hostDescription(host).defaultEffort ?? "" };
}

// A chosen model the host's catalog does not offer, or an effort the chosen
// model does not take for a host that offers effort here, cannot be started.
export function launchSettingsBlocked(
  host: AgentLaunchRequest["host"],
  model: LaunchModel,
  effort: string,
  options: LaunchHostOptions | undefined,
  effortHosts: readonly AgentLaunchRequest["host"][] = launchHosts,
): boolean {
  return (
    (hostDescription(host).modelCatalog !== undefined &&
      model !== "" &&
      !options?.models.some((item) => item.model === model)) ||
    (effortHosts.includes(host) && effortBlocked(options, model, effort, host))
  );
}
