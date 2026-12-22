import { localSettingRequest } from "./localSettingRequest.ts";
import {
  grokBuildConfigurationEndpoint,
  grokBuildRemoveEndpoint,
  grokBuildSaveEndpoint,
  type GrokBuildConfigurationStatus,
} from "./grokBuildConfiguration.ts";

export const grokBuildUpdateFailure =
  "Grok Build configuration could not be updated. Retry the operation.";

export type GrokBuildConfigurationSource = {
  readonly read: () => Promise<GrokBuildConfigurationStatus>;
  readonly save: (apiKey: string) => Promise<GrokBuildConfigurationStatus>;
  readonly remove: () => Promise<GrokBuildConfigurationStatus>;
};

async function configurationRequest(
  endpoint: string,
  body?: { readonly apiKey?: string },
): Promise<GrokBuildConfigurationStatus> {
  const answer = await localSettingRequest(
    endpoint,
    body,
    grokBuildUpdateFailure,
  );
  if (
    typeof answer !== "object" ||
    answer === null ||
    !("configured" in answer) ||
    typeof answer.configured !== "boolean"
  )
    throw new Error(
      "Grok Build configuration could not be read. Retry the operation.",
    );
  return { configured: answer.configured };
}

export const pageGrokBuildConfigurationSource: GrokBuildConfigurationSource = {
  read: () => configurationRequest(grokBuildConfigurationEndpoint),
  save: (apiKey) => configurationRequest(grokBuildSaveEndpoint, { apiKey }),
  remove: () => configurationRequest(grokBuildRemoveEndpoint, {}),
};
