import { createElement, type ComponentProps } from "react";
import { vi } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { MachineAnswer } from "../../src/agentLaunch.ts";
import { StoryStarts } from "../../src/StoryStarts.tsx";
import { launchOffers } from "../../src/launchOffers.ts";
import type { WorkEntry } from "../../src/publishedWork.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { storyStart } from "../page-objects/storyActions.ts";

type StoryLaunches = ComponentProps<typeof StoryStarts>["launches"];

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
    offersStart: boolean,
    attemptEvidence: StoryLaunches["attemptEvidence"] = "read",
    offersAnswered = true,
  ) =>
    createElement(StoryStarts, {
      label: "Launch actions",
      sourceId: source.id,
      entry: work,
      launches: {
        ...launchOffers(answer, offersAnswered),
        attemptEvidence,
        launched: [],
        creations: [],
        rereadOffers: () => {
          if (offerRead !== undefined)
            rerender(view(work, offersStart, attemptEvidence, false));
        },
        keptStartOf: () => undefined,
        runningStartOf: () => undefined,
        storyStartupOf: () => undefined,
        attemptOf: () => undefined,
        start,
      },
      offersStart,
      dependencyProblem: undefined,
      statusId: "story-startup",
    });
  const { rerender } = await mountComponent(
    offerRead?.held ? view(entry, true, "unread", false) : view(entry, true),
  );
  const group = page.getByRole("group", { name: "Launch actions" });
  return {
    group,
    execution: storyStart(group, "execution"),
    refinement: storyStart(group, "refinement"),
    start,
    show: (work: WorkEntry, offersStart = true) => {
      rerender(view(work, offersStart));
    },
    readingLaunches: () => {
      rerender(view(entry, true, "unread"));
    },
  };
}
