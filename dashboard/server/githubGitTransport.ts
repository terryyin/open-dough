export const githubGitCredentialHelper = "!gh auth git-credential";

export const githubGitCredentials = [
  "-c",
  "credential.helper=",
  "-c",
  `credential.helper=${githubGitCredentialHelper}`,
] as const;

export const githubGitEnvironment = { GIT_TERMINAL_PROMPT: "0" } as const;

export const githubGitOrigin = (repository: string) =>
  `https://github.com/${repository}.git`;
