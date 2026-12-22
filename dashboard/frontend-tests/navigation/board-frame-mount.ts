import { createElement, Fragment, useState } from "react";
import { expect, onTestFinished } from "vitest";
import { page } from "vitest/browser";
import {
  DashboardApplication,
  type DashboardSettingsSources,
} from "../../src/App.tsx";
import { ConfiguredDashboard } from "../../src/ConfiguredDashboard.tsx";
import type { DoneRecordReadSource } from "../../src/doneRecordReadSource.ts";
import type { IntentCiReadSource } from "../../src/intentCiReadSource.ts";
import type { IntentReadSource } from "../../src/intentReadSource.ts";
import type { PageReads } from "../../src/pageReads.tsx";
import { ProjectsOnPage } from "../../src/projectList.tsx";
import type { PublishedObservationReadSource } from "../../src/publishedObservationReadSource.ts";
import type { PublishedSource } from "../../src/publishedSource.ts";
import type { PublishedWork } from "../../src/publishedWork.ts";
import type { ReviewSource } from "../../src/reviewSource.ts";
import type { StoryNotesReadSource } from "../../src/storyNotesReadSource.ts";
import type { StoryReviewStatesReadSource } from "../../src/storyReviewStatesReadSource.ts";
import {
  authenticatedSessionServices,
  type SessionServices,
} from "../../src/sessionServices.ts";
import { withPagePreferences } from "../../test-support/component-mount/framePreferences.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { pageReadsSupplying } from "../../test-support/component-mount/unreadPageReads.ts";
import {
  type BoardFrameMachine,
  boardFrameMachineSessions,
} from "./board-frame-machine-sessions.ts";
import {
  boardFrameObservationSupplying,
  forceRevisionStreamDelivery,
} from "./board-frame-observation-supply.ts";

export type { BoardFrameMachine };

function DashboardWithSettings({
  projects: initialProjects,
  reads,
  settingsSources,
}: {
  readonly projects: readonly PublishedSource[];
  readonly reads: PageReads;
  readonly settingsSources: DashboardSettingsSources;
}) {
  const [projects, replaceProjects] = useState(initialProjects);
  return createElement(DashboardApplication, {
    configuration: { projects, problem: undefined, replaceProjects },
    reads,
    settingsSources,
  });
}

export async function mountBoardFrame(
  work: PublishedWork,
  viewport: { width: number; height: number },
  view: "stories" | "roster" = "stories",
  machine: BoardFrameMachine = {},
  {
    otherWork = [],
    initialSnapshot,
    detailFile,
    readProfiles,
    revisionCheck,
    intentReads,
    done,
    ci,
    ciFollowUp,
    review,
    reviewStates,
    storyNotes,
    doneCatalog,
    listPublishedSessions,
    sessions = authenticatedSessionServices,
    awaitSessionsRead = true,
    settingsSources,
    sessionsSidebar,
    messages,
    messageReadMarks,
    deployment,
  }: {
    otherWork?: readonly PublishedWork[];
    initialSnapshot?: Error | Promise<PublishedWork>;
    detailFile?: PublishedObservationReadSource["readDetailFile"];
    readProfiles?: PublishedObservationReadSource["readProfiles"];
    revisionCheck?: PublishedObservationReadSource["checkRevision"];
    intentReads?: IntentReadSource;
    done?: DoneRecordReadSource;
    ci?: IntentCiReadSource;
    ciFollowUp?: PageReads["ciFollowUp"];
    review?: ReviewSource;
    // Each project's story review states, read and changed.
    reviewStates?: StoryReviewStatesReadSource;
    // Each project's machine-local story notes.
    storyNotes?: StoryNotesReadSource;
    // A case-owned published done catalog read for every project.
    doneCatalog?: PublishedObservationReadSource["readDoneCatalog"];
    // A case-owned published sessions list for every project.
    listPublishedSessions?: PublishedObservationReadSource["listPublishedSessions"];
    // The shown session's final report, host status and terminal.
    sessions?: SessionServices;
    awaitSessionsRead?: boolean;
    settingsSources?: DashboardSettingsSources;
    // `kept` leaves the Sessions sidebar preference the case chose.
    sessionsSidebar?: "closed" | "kept";
    // This machine's held automatic start messages.
    messages?: PageReads["messages"];
    // Read marks on those messages.
    messageReadMarks?: PageReads["messageReadMarks"];
    // The page's own deployment and the one served now.
    deployment?: PageReads["deployment"];
  } = {},
) {
  withPagePreferences(sessionsSidebar === undefined ? {} : { sessionsSidebar });
  if (revisionCheck === undefined) forceRevisionStreamDelivery();
  const originalUrl = location.href;
  const originalState: unknown = history.state;
  if (view === "roster") {
    const url = new URL(originalUrl);
    url.searchParams.set("view", "roster");
    url.searchParams.set("project", work.source.id);
    history.replaceState(originalState, "", url);
  }
  onTestFinished(() => {
    history.replaceState(originalState, "", originalUrl);
  });
  const snapshots = [work, ...otherWork];
  const supply = boardFrameObservationSupplying(snapshots, {
    ...(initialSnapshot === undefined ? {} : { initialSnapshot }),
    ...(detailFile === undefined ? {} : { detailFile }),
    ...(readProfiles === undefined ? {} : { readProfiles }),
    ...(revisionCheck === undefined ? {} : { checkRevision: revisionCheck }),
    ...(doneCatalog === undefined ? {} : { doneCatalog }),
    ...(listPublishedSessions === undefined ? {} : { listPublishedSessions }),
    ...(reviewStates === undefined ? {} : { reviewStates }),
  });
  const projects = snapshots.map(({ source }) => source);
  const reads = pageReadsSupplying({
    sessions,
    observation: supply.observation,
    machine: boardFrameMachineSessions(machine),
    ...(intentReads === undefined ? {} : { intent: intentReads }),
    ...(done === undefined ? {} : { done }),
    ...(ci === undefined ? {} : { ci }),
    ...(ciFollowUp === undefined ? {} : { ciFollowUp }),
    ...(review === undefined ? {} : { review }),
    ...(reviewStates === undefined ? {} : { reviewStates }),
    ...(storyNotes === undefined ? {} : { storyNotes }),
    ...(messages === undefined ? {} : { messages }),
    ...(messageReadMarks === undefined ? {} : { messageReadMarks }),
    ...(deployment === undefined ? {} : { deployment }),
  });
  const dashboard =
    settingsSources === undefined
      ? createElement(ProjectsOnPage, {
          projects,
          replaceProjects: () => {},
          children: createElement(ConfiguredDashboard, {
            reads,
            settingsOpen: false,
            onOpenSettings: () => {},
            onDashboardReady: () => {},
          }),
        })
      : createElement(DashboardWithSettings, {
          projects,
          reads,
          settingsSources,
        });
  let pageInstance = 0;
  const mounted = await mountComponent(dashboard, {
    viewport,
    fillsViewport: true,
  });
  // Production launches settle through typed machine reads; wait out the first
  // answer before cases interact so Cancel→Enter reopen is not racing that
  // Board/Recently done update (Slice 4 removed the sync useAgentLaunches mock).
  // Failed or empty published reads show no Board — only wait when Taken is up.
  if (view === "stories") {
    await expect
      .element(page.getByRole("button", { name: /^Start session in / }))
      .toBeVisible();
    await expect
      .poll(() => {
        const taken = page.getByRole("region", { name: "Taken" }).query();
        if (taken === null) return true;
        if (
          awaitSessionsRead &&
          page.getByText("Reading sessions…").query() !== null
        )
          return false;
        return (
          page
            .getByRole("region", { name: "Taken" })
            .getByText(/^\d+ entr(?:y|ies)$/)
            .query() !== null
        );
      })
      .toBe(true);
  }
  return {
    remount: () => {
      pageInstance += 1;
      mounted.rerender(
        createElement(Fragment, { key: pageInstance }, dashboard),
      );
    },
    revisionChanged: supply.revisionChanged,
    revisionCheckFailed: supply.revisionCheckFailed,
    queueSnapshot: supply.queueSnapshot,
    snapshotAsks: supply.snapshotAsks,
    detailPaths: supply.detailPaths,
    subscriptionCount: supply.subscriptionCount,
    ciFollowUpStream: supply.ciFollowUpStream,
    reviewStatesStreamed: supply.reviewStatesStreamed,
    revisionStreamLost: supply.revisionStreamLost,
    revisionUnchanged: supply.revisionUnchanged,
  };
}
