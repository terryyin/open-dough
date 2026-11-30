// The ids of a story card's parts, derived from the story's identity so that
// controls outside the card, such as the Dashboard action row's, can refer to
// them. The page shows one card per identity.
export function storyCardIds(identity: string) {
  const key = identity.replace(/[^a-zA-Z0-9_-]/g, "-");
  return {
    detail: `story-detail-${key}`,
    // What says the story's startup, which the card and the row's actions
    // for the story are described by while it starts.
    startupStatus: `story-startup-${key}`,
  } as const;
}
