import type { publishBacklogOrder } from "../../src/backlogOrderClient.ts";
import { BacklogEditor } from "../../src/BacklogEditor.tsx";
import { createElement, Fragment, useState, type ReactNode } from "react";
import { onTestFinished } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { MachineSessions } from "../../src/agentLaunches.ts";
import type { LaunchAttemptSource } from "../../src/launchAttempts.ts";
import { Board } from "../../src/Board.tsx";
import { SelectedStoryActions } from "../../src/SelectedStoryActions.tsx";
import "../../src/dashboard-actions.css";
import { DashboardBanner } from "../../src/DashboardBanner.tsx";
import { LaunchesOnPage } from "../../src/pageLaunches.ts";
import { PageFrame } from "../../src/PageFrame.tsx";
import { ProjectsOnPage } from "../../src/projectList.tsx";
import type { PublishedWork } from "../../src/publishedWork.ts";
import type { PublishedObservationReadSource } from "../../src/publishedObservationReadSource.ts";
import { PageReadsOnPage } from "../../src/pageReads.tsx";
import { PerspectiveScroll } from "../../src/perspectiveScroll.tsx";
import type { DoneRecordReadSource } from "../../src/doneRecordReadSource.ts";
import type { ReviewSource } from "../../src/reviewSource.ts";
import { authenticatedSessionServices } from "../../src/sessionServices.ts";
import { StoryNavigationOnPage } from "../../src/storyNavigation.tsx";
import { StoryLaunchHandoffOnPage } from "../../src/storyLaunchHandoff.tsx";
import {
  formerPositionKey,
  positionKey,
  withFramePreference,
  withPagePreferences,
} from "../../test-support/component-mount/framePreferences.ts";
import { listingPublishedSessions } from "../../test-support/component-mount/listingPublishedSessions.ts";
import { machineSessionsRefusing } from "../../test-support/component-mount/machineSessionsAnswering.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { pageReadsSupplying } from "../../test-support/component-mount/unreadPageReads.ts";
import { boardLaunching } from "./board-launching.ts";
import { emulateMedia } from "../review/browser-session.ts";

const refusal = "This Board reading does not operate a session.";
const unexpected = () => {
  throw new Error(refusal);
};

export const noSessions: MachineSessions = {
  ...machineSessionsRefusing({
    answer: makeMe.aMachineAnswer.please(),
    refusal,
  }),
  alerts: { available: true },
};

function ReadingBoard({
  projects,
  sessions,
  publish,
  beforeBoard,
}: {
  projects: readonly PublishedWork[];
  sessions: MachineSessions;
  publish: typeof publishBacklogOrder;
  beforeBoard: ((work: PublishedWork) => ReactNode) | undefined;
}) {
  const [selected, select] = useState(projects[0]?.source.id);
  const work =
    projects.find(({ source }) => source.id === selected) ?? projects[0];
  if (work === undefined) throw new Error("Supply work for the Board to read.");
  const sources = projects.map(({ source }) => source);
  const choose = (source: PublishedWork["source"]) => {
    select(source.id);
  };
  return createElement(ProjectsOnPage, {
    projects: sources,
    replaceProjects: unexpected,
    children: createElement(PageFrame, {
      sessions,
      stories: {
        selected: work.source.id,
        shown: work.source.id,
        select: choose,
        show: choose,
        development: true,
        work,
      },
      children: createElement(StoryNavigationOnPage, {
        value: { follow: unexpected, opening: undefined },
        children: [
          createElement(DashboardBanner, {
            key: "banner",
            source: work.source,
            onOpenSettings: unexpected,
            onSelect: choose,
          }),
          // The action row's actions for the selected story.
          createElement(
            "nav",
            {
              key: "actions",
              className: "dashboard-actions",
              "aria-label": "Dashboard actions",
            },
            createElement(SelectedStoryActions, {
              sourceId: work.source.id,
              work,
              launches: sessions,
              // The row's Review changes is not part of this mount.
              reviewChanges: () => null,
            }),
          ),
          createElement(
            PerspectiveScroll,
            { key: "board", perspective: "board" },
            createElement(BacklogEditor, {
              work,
              launches: sessions,
              publish,
              children: createElement(
                Fragment,
                null,
                beforeBoard &&
                  createElement(
                    "div",
                    { className: "page-header" },
                    beforeBoard(work),
                  ),
                createElement(
                  "main",
                  null,
                  createElement(Board, {
                    sourceId: work.source.id,
                    project: work.source.label,
                    work,
                    launches: sessions,
                    onOpenRoster: unexpected,
                  }),
                ),
              ),
            }),
          ),
        ],
      }),
    }),
  });
}

export async function mountBoard(
  projects: readonly PublishedWork[],
  viewport: { width: number; height: number },
  observed: Partial<
    Pick<
      MachineSessions,
      "records" | "launched" | "start" | "keptStartOf" | "sessionPolicyOffer"
    >
  > = {},
  {
    reviews,
    publish = unexpected,
    readSnapshot = unexpected,
    accept,
    beforeBoard,
    sessionsSidebar = "closed",
    done,
  }: {
    reviews?: ReviewSource;
    publish?: typeof publishBacklogOrder;
    readSnapshot?: PublishedObservationReadSource["readSnapshot"];
    // The local service's answer to a launch; the page's launches ask it.
    accept?: LaunchAttemptSource["accept"];
    beforeBoard?: (work: PublishedWork) => ReactNode;
    sessionsSidebar?: "closed" | "kept";
    done?: DoneRecordReadSource;
  } = {},
) {
  // A column move still runs its slide, including transitionrun. The product's
  // 200ms ease is not what these cases observe.
  const style = document.head.appendChild(document.createElement("style"));
  style.textContent = ".board-row[data-sliding] { transition-duration: 1ms; }";
  onTestFinished(() => {
    style.remove();
  });
  withPagePreferences({ sessionsSidebar });
  let sessions = { ...noSessions, ...observed };
  let work = projects;
  const reading = (next: readonly PublishedWork[], key = 0) => {
    const launched = boardLaunching(accept, sessions, (launches) =>
      createElement(LaunchesOnPage, {
        value: launches,
        children: createElement(StoryLaunchHandoffOnPage, {
          children: createElement(ReadingBoard, {
            key,
            projects: next,
            beforeBoard,
            publish,
            sessions: launches,
          }),
        }),
      }),
    );
    const reads = pageReadsSupplying({
      observation: {
        ...pageReadsSupplying({}).observation,
        readSnapshot,
        listPublishedSessions: listingPublishedSessions(),
      },
      sessions: authenticatedSessionServices,
      ...(reviews === undefined
        ? {}
        : {
            review: reviews,
            storyNotes: () => Promise.resolve({ kind: "notes", notes: {} }),
          }),
      ...(done === undefined ? {} : { done }),
    });
    return createElement(PageReadsOnPage, { reads, children: launched });
  };
  const { rerender } = await mountComponent(reading(projects), {
    viewport,
    fillsViewport: true,
  });
  return {
    supply: (next: readonly PublishedWork[]) => {
      work = next;
      rerender(reading(next));
    },
    supplySessions: (records: NonNullable<MachineSessions["records"]>) => {
      sessions = { ...sessions, records, launched: records };
      rerender(reading(work));
    },
    restart: (key: number) => {
      rerender(reading(projects, key));
    },
  };
}

export function withBoardStorage(initial?: string) {
  withFramePreference(positionKey, initial ?? null);
  withFramePreference(formerPositionKey, null);
}

export function reducedBoardMotion() {
  return emulateMedia([{ name: "prefers-reduced-motion", value: "reduce" }]);
}
