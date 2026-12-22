// General machine-local Grok Build cloud access; browser reads contain status only.
export const grokBuildConfigurationEndpoint = "/__grok-build-configuration";
export const grokBuildSaveEndpoint = `${grokBuildConfigurationEndpoint}/save`;
export const grokBuildRemoveEndpoint = `${grokBuildConfigurationEndpoint}/remove`;
export type GrokBuildConfigurationStatus = { readonly configured: boolean };
