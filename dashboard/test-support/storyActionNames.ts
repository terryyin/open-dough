// A story's action names, named once for the Playwright story card controls
// (storyCardControls.ts) and the mounted story actions
// (frontend-tests/page-objects/storyActions.ts).
export type StoryWorkflow = "execution" | "refinement";

export const storyActionNames = {
  start: (workflow: StoryWorkflow) => `Start ${workflow}`,
  // The selected Story card's Inspect, a disclosure expanded while the
  // card's detail is open.
  inspect: "Detail",
  // The Dashboard action row's group for the page's selected story.
  selectedStoryActions: "Selected story actions",
};
