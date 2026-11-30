// The ids of a story card's parts, derived from the story's identity so that
// controls outside the card, such as the Dashboard action row's, can refer to
// them. The page shows one card per identity.
import type { LaunchWorkflow } from "./agentLaunch.ts";

export function storyCardIds(identity: string) {
  const key = identity.replace(/[^a-zA-Z0-9_-]/g, "-");
  return {
    detail: `story-detail-${key}`,
    // What says the story's startup, which the card and the row's actions
    // for the story are described by while it starts.
    startupStatus: `story-startup-${key}`,
    // The answer of a workflow's launch that did not start, which the row's
    // Start for that workflow is described by.
    launchAnswer: (workflow: LaunchWorkflow) =>
      `story-launch-answer-${key}-${workflow}`,
  } as const;
}
