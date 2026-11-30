// A story's action names, named once for the Playwright story card controls
// (storyCardControls.ts) and the mounted story actions
// (frontend-tests/page-objects/storyActions.ts).
export type StoryWorkflow = "execution" | "refinement";

export const storyActionNames = {
  start: (workflow: StoryWorkflow) => `Start ${workflow}`,
  // Inspect story is named Hide detail while the story's detail is open.
  inspect: "Inspect story",
  hideDetail: "Hide detail",
  // Inspect story, by either name it holds.
  inspection: /^(?:Inspect story|Hide detail)$/,
  // The Dashboard action row's group for the page's selected story.
  selectedStoryActions: "Selected story actions",
};
