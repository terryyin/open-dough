import { createElement, type ComponentProps } from "react";
import { vi } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { MachineAnswer } from "../../src/agentLaunch.ts";
import { SelectedBacklogStarts } from "../../src/SelectedBacklogStarts.tsx";
import "../../src/dashboard-actions.css";
import { launchOffers } from "../../src/launchOffers.ts";
import { StoryLaunchHandoffOnPage } from "../../src/storyLaunchHandoff.tsx";
import type { WorkEntry } from "../../src/publishedWork.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { startIn } from "../page-objects/storyActions.ts";
import { storyActionNames as names } from "../../test-support/storyActionNames.ts";

type StoryLaunches = ComponentProps<typeof SelectedBacklogStarts>["launches"];

export async function mountStoryLaunches(
  entry: WorkEntry,
  {
    establishesExecution = false,
    offerRead,
  }: {
    establishesExecution?: boolean;
    offerRead?: { answer: MachineAnswer; held: boolean };
  } = {},
) {
  const source = makeMe.aPublishedSource.openDough.please();
  const machine = makeMe.aMachineAnswer;
  const read = establishesExecution
    ? machine.establishing({
        source: source.id,
        workflow: "execution",
        host: "claude",
      })
    : machine;
  const start = vi.fn<StoryLaunches["start"]>().mockResolvedValue(true);
  const answer = offerRead?.answer ?? read.please();
  const view = (
    work: WorkEntry,
    attemptEvidence: StoryLaunches["attemptEvidence"] = "read",
    offersAnswered = true,
  ) =>
    createElement(StoryLaunchHandoffOnPage, {
      children: createElement(SelectedBacklogStarts, {
        sourceId: source.id,
        entry: work,
        hasOpenSession: false,
        dependencyProblem: undefined,
        launches: {
          ...launchOffers(answer, offersAnswered),
          attemptEvidence,
          rereadOffers: () => {
            if (offerRead !== undefined)
              rerender(inRow(view(work, attemptEvidence, false)));
          },
          keptStartOf: () => undefined,
          storyStartupOf: () => undefined,
          attemptOf: () => undefined,
          start,
        },
      }),
    });
  // The Starts sit in the Dashboard action row, as for the selected story.
  const inRow = (starts: ReturnType<typeof view>) =>
    createElement(
      "nav",
      { className: "dashboard-actions", "aria-label": "Dashboard actions" },
      createElement(
        "div",
        {
          role: "group",
          "aria-label": names.selectedStoryActions,
          className: "selected-story-actions",
        },
        starts,
      ),
    );
  const { rerender } = await mountComponent(
    inRow(offerRead?.held ? view(entry, "unread", false) : view(entry)),
  );
  const group = page.getByRole("group", { name: names.selectedStoryActions });
  return {
    group,
    execution: startIn(group, "execution"),
    refinement: startIn(group, "refinement"),
    start,
    show: (work: WorkEntry) => {
      rerender(inRow(view(work)));
    },
    readingLaunches: () => {
      rerender(inRow(view(entry, "unread")));
    },
  };
}
