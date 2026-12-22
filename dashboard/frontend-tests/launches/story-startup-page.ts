import { createElement } from "react";
import { vi } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { MachineAnswer } from "../../src/agentLaunch.ts";
import type { LaunchAttemptSource } from "../../src/launchAttempts.ts";
import { launchOffers } from "../../src/launchOffers.ts";
import { SessionsOnPage } from "../../src/pageSessions.ts";
import type { WorkEntry } from "../../src/publishedWork.ts";
import { StartupAnnouncer } from "../../src/StartupAnnouncer.tsx";
import { StartupRecovery } from "../../src/StartupRecovery.tsx";
import { StoryLaunchHandoffOnPage } from "../../src/storyLaunchHandoff.tsx";
import { PageReadsOnPage } from "../../src/pageReads.tsx";
import type { StoryNotesAnswer } from "../../src/storyNote.ts";
import type { AttemptEvidence } from "../../src/startupRecoveries.ts";
import { wholeHistory } from "../../test-support/component-mount/machineSessionsAnswering.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { pageReadsSupplying } from "../../test-support/component-mount/unreadPageReads.ts";
import { inertPageSessions } from "../sessions/inert-page-sessions.ts";
import { useMountedLaunchAttempts } from "./mounted-launch-attempts.ts";
import { startIn } from "../page-objects/storyActions.ts";
import { storyActionNames as names } from "../../test-support/storyActionNames.ts";
import { SelectedStoryActions } from "../../src/SelectedStoryActions.tsx";
import { CardSituation, SelectedOnPage } from "./selected-story-card.ts";
import "../../src/dashboard-actions.css";

const project = makeMe.aPublishedSource.openDough.please();
const work = makeMe.aPublishedWork.of(project).at("a".repeat(40)).please();
type ReadState = {
  machine: MachineAnswer;
  answeredAsk: number;
  evidence: AttemptEvidence;
};

function StartupOnPage({
  entry,
  other,
  read,
  source,
  reread,
  taken,
}: {
  entry: WorkEntry;
  other: WorkEntry | undefined;
  read: ReadState;
  source: LaunchAttemptSource;
  reread: () => void;
  taken: boolean;
}) {
  const { machine, answeredAsk, evidence } = read;
  const attempts = useMountedLaunchAttempts(machine, source, answeredAsk, {
    evidence,
    reread,
  });
  const launches = {
    ...launchOffers(machine, true),
    ...attempts,
    rereadOffers: reread,
    keptStartOf: () => undefined,
    runningStartOf: () => undefined,
    records: machine.records,
    history: wholeHistory,
    launched: machine.records,
    creations: machine.creations,
    workspaces: machine.workspaces,
  };
  const shown = makeMe.aPublishedWork
    .with({
      ...work,
      backlog: [...(taken ? [] : [entry]), ...(other ? [other] : [])],
      taken: taken ? [entry] : [],
    })
    .please();
  return createElement(
    "main",
    null,
    createElement(CardSituation, {
      project: project.id,
      work: shown,
      entry,
      launches,
      taken,
    }),
    createElement(
      "nav",
      { className: "dashboard-actions", "aria-label": "Dashboard actions" },
      createElement(SelectedStoryActions, {
        sourceId: project.id,
        work: shown,
        launches,
        // The row's Review changes is not part of this mount.
        reviewChanges: () => null,
      }),
    ),
    other === undefined
      ? null
      : createElement(CardSituation, {
          project: project.id,
          work: shown,
          entry: other,
          launches,
          taken: false,
        }),
    createElement(StartupRecovery, {
      items: attempts.recoveriesOf(project.id),
      evidence: attempts.attemptEvidence,
      actions: attempts,
    }),
    createElement(StartupAnnouncer, {
      sourceId: project.id,
      startups: attempts.storyStartupsOf(project.id),
    }),
  );
}

export async function mountStoryStartup(
  entry: WorkEntry,
  {
    other,
    machine = makeMe.aMachineAnswer.please(),
    evidence = "read",
    taken = false,
    notes = { kind: "notes", notes: {} },
    viewport,
  }: {
    other?: WorkEntry;
    machine?: MachineAnswer;
    evidence?: AttemptEvidence;
    taken?: boolean;
    notes?: StoryNotesAnswer;
    viewport?: { width: number; height: number };
  } = {},
) {
  const accept = vi.fn<LaunchAttemptSource["accept"]>();
  const reread = vi.fn();
  const source = {
    accept,
    waitForChange: vi
      .fn<LaunchAttemptSource["waitForChange"]>()
      .mockResolvedValue(undefined),
  };
  const reads = pageReadsSupplying({
    storyNotes: () => Promise.resolve(notes),
  });
  const view = (read: ReadState) =>
    createElement(SessionsOnPage, {
      value: inertPageSessions,
      children: createElement(PageReadsOnPage, {
        reads,
        children: createElement(SelectedOnPage, {
          project: project.id,
          identity: entry.identity,
          children: createElement(StoryLaunchHandoffOnPage, {
            children: createElement(StartupOnPage, {
              entry,
              other,
              read,
              source,
              reread,
              taken,
            }),
          }),
        }),
      }),
    });
  let state: ReadState = { machine, answeredAsk: 0, evidence };
  const { rerender } = await mountComponent(
    view(state),
    viewport === undefined ? undefined : { viewport },
  );
  const card = page.getByRole("article", { name: entry.title, exact: true });
  // The Dashboard action row's actions for the story, which is selected.
  const actions = page.getByRole("group", {
    name: names.selectedStoryActions,
  });
  return {
    accept,
    reread,
    card,
    actions,
    execution: startIn(actions, "execution"),
    refinement: startIn(actions, "refinement"),
    recovery: page.getByRole("region", { name: "Startup recovery" }),
    announcement: page.getByRole("log", { name: "Startup announcements" }),
    read: (next: MachineAnswer) => {
      state = {
        ...state,
        machine: next,
        answeredAsk: state.answeredAsk + 1,
        evidence: "read",
      };
      rerender(view(state));
    },
    readDoesNotAnswer: () => {
      state = { ...state, evidence: "unanswered" };
      rerender(view(state));
    },
  };
}
