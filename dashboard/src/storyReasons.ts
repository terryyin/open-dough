// The ids of what a story's controls are described by, derived from the
// story's identity so any control of the story on the page can address them.

import type { LaunchWorkflow } from "./agentLaunch.ts";

const storyId = (identity: string) => identity.replace(/[^a-zA-Z0-9_-]/g, "-");

export function storyReasonIds(identity: string) {
  const story = storyId(identity);
  const status = `story-startup-${story}`;
  return {
    // The story's detail (`./StoryDetail.tsx`).
    detail: `story-detail-${story}`,
    // What says the story's startup.
    status,
    evidence: `${status}-evidence`,
    sessionOpen: `${status}-session-open`,
    dependencies: `${status}-dependencies`,
    // The answer the story's card shows for its Start of `workflow`.
    answer: (workflow: LaunchWorkflow) =>
      `story-launch-answer-${story}-${workflow}`,
  } as const;
}
