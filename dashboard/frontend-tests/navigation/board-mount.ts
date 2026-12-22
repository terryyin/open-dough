import type { publishBacklogOrder } from "../../src/backlogOrderClient.ts";
import { createElement, type ReactNode } from "react";
import { onTestFinished } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { MachineSessions } from "../../src/agentLaunches.ts";
import type { MachineAnswer } from "../../src/agentLaunch.ts";
import { LaunchesOnPage } from "../../src/pageLaunches.ts";
import type { PublishedWork } from "../../src/publishedWork.ts";
import type { PublishedObservationReadSource } from "../../src/publishedObservationReadSource.ts";
import { PageReadsOnPage } from "../../src/pageReads.tsx";
import type { DoneRecordReadSource } from "../../src/doneRecordReadSource.ts";
import type { ReviewSource } from "../../src/reviewSource.ts";
import { authenticatedSessionServices } from "../../src/sessionServices.ts";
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
import {
  boardLaunching,
  type BoardLaunching,
  type MachineReading,
} from "./board-launching.ts";
import { ReadingBoard } from "./reading-board.ts";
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
    launching,
    beforeBoard,
    sessionsSidebar = "closed",
    done,
  }: {
    reviews?: ReviewSource;
    publish?: typeof publishBacklogOrder;
    readSnapshot?: PublishedObservationReadSource["readSnapshot"];
    // What the page's launches ask; without it they are refused.
    launching?: BoardLaunching | undefined;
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
  let machineReading: MachineReading = {
    machine: makeMe.aMachineAnswer.please(),
    answeredAsk: 0,
  };
  let work = projects;
  const reading = (next: readonly PublishedWork[], key = 0) => {
    const launched = boardLaunching({
      launching,
      reading: machineReading,
      work: next[0],
      sessions,
      render: (launches) =>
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
    });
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
    // The machine's next answered read, which the page's launches follow.
    answerMachine: (machine: MachineAnswer) => {
      machineReading = {
        machine,
        answeredAsk: machineReading.answeredAsk + 1,
      };
      rerender(reading(work));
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
