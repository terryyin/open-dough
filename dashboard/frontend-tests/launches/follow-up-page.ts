// A Done story's Follow up composer mounted on its Start session control, with
// the story's notes read and its retained and published sessions offered. The
// host declines every start, so a case reads what Start requested from
// `accept`. Cases: ./follow-up-note-handoff.spec.ts and
// ./follow-up-session-choices.spec.ts.

import { createElement } from "react";
import { vi } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import type { DoneRecordReadSource } from "../../src/doneRecordReadSource.ts";
import type { LaunchAttemptSource } from "../../src/launchAttempts.ts";
import type { LaunchRecord } from "../../src/launchRecord.ts";
import { StartSession } from "../../src/StartSession.tsx";
import { storyContext, storyName } from "../../src/followUpContext.ts";
import type { FollowUpFile } from "../../src/followUpRequest.ts";
import {
  storyFollowUpSessions,
  type FollowUpSession,
} from "../../src/followUpSessions.ts";
import type { PublishedSessionRecord } from "../../src/publishedSessionRecord.ts";
import { PageReadsOnPage } from "../../src/pageReads.tsx";
import type { StoryNotesAnswer } from "../../src/storyNote.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { pageReadsSupplying } from "../../test-support/component-mount/unreadPageReads.ts";
import { adHocLaunches, launchDialog } from "./ad-hoc-launch-page.ts";
import { useMountedLaunchAttempts } from "./mounted-launch-attempts.ts";
import {
  mountBoardFrame,
  type BoardFrameMachine,
} from "../navigation/board-frame-mount.ts";
import { boardWork } from "../navigation/board-work.ts";

const project = makeMe.aPublishedSource.openDough.please();
const machine = makeMe.aMachineAnswer.please();
// The story revision the Follow up names as its source.
export const followUpRevision = "7".repeat(40);

type FollowUpStory = { readonly identity: string; readonly title: string };
const done = (story: FollowUpStory) => ({
  ...story,
  completedAt: "2026-11-17T00:00:00.000Z",
});

function FollowUpOnPage({
  story,
  file,
  source,
  sessions,
}: {
  story: FollowUpStory;
  file: FollowUpFile | undefined;
  source: LaunchAttemptSource;
  sessions: readonly FollowUpSession[] | undefined;
}) {
  const { adHocAttemptOf, startAdHoc } = useMountedLaunchAttempts(
    machine,
    source,
    0,
  );
  const { sessionPolicyOffer, rereadOffers } = adHocLaunches();
  return createElement(StartSession, {
    project: project.label,
    sourceId: project.id,
    launches: { adHocAttemptOf, startAdHoc, sessionPolicyOffer, rereadOffers },
    presentTerminal: () => undefined,
    followUp: {
      name: storyName(done(story)),
      context: storyContext(done(story), []),
      source: {
        story: {
          identity: story.identity,
          revision: followUpRevision,
          ...(file === undefined ? {} : { file }),
        },
      },
      ...(sessions === undefined ? {} : { sessions }),
    },
  });
}

// Mounts the story's Follow up, anchored on a reviewed file or line when
// given, and opens its composer.
export async function openStoryFollowUp(
  story: FollowUpStory,
  {
    notes = { kind: "notes", notes: { [story.identity]: [] } },
    file,
    sessions,
  }: {
    notes?: StoryNotesAnswer;
    file?: FollowUpFile;
    sessions?: {
      retained: readonly LaunchRecord[];
      published: readonly PublishedSessionRecord[];
    };
  } = {},
) {
  const accept = vi.fn<LaunchAttemptSource["accept"]>().mockResolvedValue({
    kind: "failed",
    explanation: "The test host declined this start.",
  });
  const source = {
    accept,
    waitForChange: vi
      .fn<LaunchAttemptSource["waitForChange"]>()
      .mockResolvedValue(undefined),
  };
  const offered =
    sessions &&
    storyFollowUpSessions(
      sessions.retained,
      sessions.published,
      project.id,
      story.identity,
    );
  await mountComponent(
    createElement(PageReadsOnPage, {
      reads: pageReadsSupplying({ storyNotes: () => Promise.resolve(notes) }),
      children: createElement(FollowUpOnPage, {
        story,
        file,
        source,
        sessions: offered,
      }),
    }),
  );
  const launcher = page.getByRole("button", {
    name: `Follow up ${storyName(done(story))}`,
  });
  await launcher.click();
  return { launcher, form: launchDialog(), accept };
}

export const eligibleDone = {
  identity: "SEED-826#eligible",
  title: "Follow up the selected story",
};
export const withheldDone = {
  identity: "SEED-827#withheld",
  title: "Keep the terminal open",
};
export const otherDone = {
  identity: "SEED-828#other",
  title: "Follow up the other story",
};
const takenDone = {
  identity: "SEED-59#story",
  title: "Repair the installer's update report",
};

type NamedStory = { readonly identity: string; readonly title: string };

const closedSession = (story: NamedStory, sessionId: string) =>
  makeMe.aLaunchRecord
    .executing(story)
    .inClaudeSession({ sessionId })
    .markedDoneAt("2026-11-17T00:00:00.000Z")
    .please();

// Mounts the real Board. `hold` keeps those done bodies unread until release.
// The default Taken story keeps a session that still opens its terminal, so
// its own Follow up stays withheld.
export async function mountDoneFollowUps({
  stories,
  unavailable = [],
  reopenable = [],
  accept,
  hold = [],
}: {
  readonly stories: readonly NamedStory[];
  readonly unavailable?: readonly NamedStory[];
  readonly reopenable?: readonly NamedStory[];
  readonly accept?: BoardFrameMachine["accept"];
  readonly hold?: readonly string[];
}) {
  const { done, doneReads } = makeMe.aDoneCatalog
    .holding(
      stories.map((story, index) =>
        makeMe.aDoneRecord
          .completed({
            ...story,
            completedAt: minutesAgo((index + 1) * 24 * 60),
          })
          .please(),
      ),
    )
    .please();
  const work = boardWork([], { done });
  const fileOf = (identity: string) =>
    done.records.find((record) => record.identity === identity)?.fileName ?? "";
  const waiting = new Map<string, Promise<void>>();
  const releaseHeld = new Map<string, () => void>();
  for (const identity of hold) {
    const file = fileOf(identity);
    waiting.set(
      file,
      new Promise((resolve) => {
        releaseHeld.set(identity, () => {
          waiting.delete(file);
          resolve();
        });
      }),
    );
  }
  const bodies: DoneRecordReadSource = {
    readBodies: async (project, revision, files, signal) => {
      await Promise.all(
        files.flatMap((file) => {
          const pending = waiting.get(file);
          return pending === undefined ? [] : [pending];
        }),
      );
      return doneReads.readBodies(project, revision, files, signal);
    },
  };
  await mountBoardFrame(
    { ...work, done: { ...done, revision: work.revision } },
    { width: 2400, height: 900 },
    "stories",
    {
      answer: makeMe.aMachineAnswer
        .observingDone(
          ...[...reopenable, takenDone].map((story, index) =>
            closedSession(story, `reopen-${String(index)}`),
          ),
        )
        .observingUnavailable(
          ...unavailable.map((story, index) =>
            closedSession(story, `closed-${String(index)}`),
          ),
        )
        .please(),
      ...(accept === undefined ? {} : { accept }),
    },
    { done: bodies },
  );
  return {
    revision: work.revision,
    release: (identity: string) => {
      releaseHeld.get(identity)?.();
    },
  };
}
