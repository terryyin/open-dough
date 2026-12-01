// Typed observation replies for Board frame ConfiguredDashboard mounts.
import { onTestFinished } from "vitest";
import type { PublishedSnapshot } from "../../src/authenticatedRead.ts";
import type { PublishedObservationReadSource } from "../../src/publishedObservationReadSource.ts";
import type { PublishedWork } from "../../src/publishedWork.ts";
import type {
  RevisionCheck,
  RevisionStreamHandlers,
  RevisionStreamSubscription,
} from "../../src/revisionCheckRead.ts";
import type { StoryReviewStatesReadSource } from "../../src/storyReviewStatesReadSource.ts";
import { pageReadsSupplying } from "../../test-support/component-mount/unreadPageReads.ts";
import {
  backlogMarkdownOf,
  readBoardFixtureFile,
  rosterProfileTexts,
} from "./board-frame-fixture-text.ts";

export {
  backlogMarkdownOf,
  forceRevisionStreamDelivery,
} from "./board-frame-fixture-text.ts";

type SnapshotAnswer =
  | PublishedWork
  | Promise<PublishedWork>
  | Error
  | ((signal: AbortSignal) => Promise<PublishedWork>);

export function holdPublishedSnapshot(work: PublishedWork) {
  let answer: (work: PublishedWork) => void = () => {};
  const snapshot = new Promise<PublishedWork>((resolve) => {
    answer = resolve;
  });
  const release = () => {
    answer(work);
  };
  onTestFinished(release);
  return { snapshot, release };
}

export type BoardFrameObservation = {
  readonly observation: PublishedObservationReadSource;
  readonly snapshotAsks: {
    readonly sourceId: string;
    readonly revision: string | undefined;
  }[];
  readonly detailPaths: string[];
  readonly queueSnapshot: (work: SnapshotAnswer) => void;
  readonly revisionChanged: (revision: string) => void;
  readonly revisionCheckFailed: (error: Error) => void;
  readonly subscriptionCount: () => number;
  readonly ciFollowUpStream: () => RevisionStreamHandlers["ciFollowUps"];
  // The held stream's review states of these projects, read from the frame's
  // review source, as the stream's snapshot at open or after a change.
  readonly reviewStatesStreamed: (projects: readonly string[]) => Promise<void>;
  // The held stream's next sample: the revision it opened at, unchanged.
  readonly revisionUnchanged: () => void;
  // The held stream's transport is lost.
  readonly revisionStreamLost: () => void;
};

export function boardFrameObservationSupplying(
  snapshots: readonly PublishedWork[],
  {
    initialSnapshot,
    detailFile,
    readProfiles,
    checkRevision,
    doneCatalog,
    listPublishedSessions,
    reviewStates,
  }: {
    initialSnapshot?: Error | Promise<PublishedWork>;
    detailFile?: PublishedObservationReadSource["readDetailFile"];
    readProfiles?: PublishedObservationReadSource["readProfiles"];
    checkRevision?: PublishedObservationReadSource["checkRevision"];
    // A case-owned done catalog read, in place of each snapshot's catalog.
    doneCatalog?: PublishedObservationReadSource["readDoneCatalog"];
    // A case-owned published sessions list, in place of each snapshot's list.
    listPublishedSessions?: PublishedObservationReadSource["listPublishedSessions"];
    reviewStates?: StoryReviewStatesReadSource;
  } = {},
): BoardFrameObservation {
  const bySource = new Map(snapshots.map((work) => [work.source.id, work]));
  const queued: SnapshotAnswer[] = [];
  if (initialSnapshot !== undefined) queued.push(initialSnapshot);
  const snapshotAsks: BoardFrameObservation["snapshotAsks"] = [];
  const detailPaths: string[] = [];
  const streamHandlers: RevisionStreamHandlers[] = [];
  let streamSequence = 0;
  const openedRevision = new WeakMap<RevisionStreamHandlers, string>();
  const unread = pageReadsSupplying({}).observation;
  const heldStream = () => {
    const handlers = streamHandlers.at(-1);
    if (handlers === undefined)
      throw new Error("The Board hasn't bound its revision subscription.");
    return handlers;
  };

  const resolveSnapshot = async (
    sourceId: string,
    signal: AbortSignal,
    knownRevision: string | undefined,
  ): Promise<PublishedSnapshot> => {
    snapshotAsks.push({ sourceId, revision: knownRevision });
    let work: PublishedWork | undefined;
    if (queued.length > 0) {
      const next = queued.shift();
      if (next === undefined) {
        throw new Error(`Queued snapshot for ${sourceId} vanished.`);
      }
      if (next instanceof Error) throw next;
      work = await (typeof next === "function" ? next(signal) : next);
      bySource.set(work.source.id, work);
    } else {
      work = bySource.get(sourceId);
      if (work === undefined) {
        throw new Error(`No published work fixture for ${sourceId}.`);
      }
      if (knownRevision !== undefined && knownRevision !== work.revision) {
        throw new Error(
          `No queued snapshot for ${sourceId} at ${knownRevision}.`,
        );
      }
    }
    return {
      revision: work.revision,
      backlog: backlogMarkdownOf(work),
      ...(knownRevision === undefined && {
        askedAt: work.refAskedAt,
        confirmedAt: work.confirmedAt,
      }),
    };
  };

  const observation: PublishedObservationReadSource = {
    ...unread,
    readSnapshot: (...[source, signal, knownRevision]) =>
      resolveSnapshot(source.id, signal, knownRevision),
    readDetailFile: (...args) => {
      const [, path] = args;
      detailPaths.push(path);
      if (detailFile !== undefined) return detailFile(...args);
      return readBoardFixtureFile(bySource.values(), path);
    },
    readProfiles:
      readProfiles ??
      ((...[source]) => {
        const work = bySource.get(source.id);
        if (work?.roster?.status === "read") {
          return Promise.resolve({
            profiles: rosterProfileTexts(work.roster),
            settings: undefined,
          });
        }
        return Promise.resolve({ profiles: [], settings: undefined });
      }),
    readProfileAddition: () =>
      Promise.resolve({
        commit: "c".repeat(40),
        committerName: "Board",
        committedAt: "2026-01-01T00:00:00.000Z",
        login: "board",
      }),
    readDoneCatalog: (...[source, ...rest]) => {
      if (doneCatalog !== undefined) return doneCatalog(source, ...rest);
      const work = bySource.get(source.id);
      const done = work?.done;
      if (done?.status === "catalogued") {
        return Promise.resolve({
          status: "catalogued" as const,
          records: [...done.records],
          unreadable: [...done.unreadable],
        });
      }
      return Promise.resolve({
        status: "catalogued" as const,
        records: [],
        unreadable: [],
      });
    },
    listPublishedSessions: (...[source, ...rest]) => {
      if (listPublishedSessions !== undefined)
        return listPublishedSessions(source, ...rest);
      const work = bySource.get(source.id);
      const sessions = work?.publishedSessions;
      if (sessions?.status === "listed") {
        return Promise.resolve(sessions.sessions);
      }
      return Promise.resolve([]);
    },
    checkRevision:
      checkRevision ??
      (() =>
        Promise.resolve({
          changed: false,
          heads: new Map(),
        } satisfies RevisionCheck)),
    subscribeRevision: (...[, shown, handlers]) => {
      streamHandlers.push(handlers);
      openedRevision.set(handlers, shown);
      return {
        close: () => {
          const at = streamHandlers.indexOf(handlers);
          if (at >= 0) streamHandlers.splice(at, 1);
        },
      } satisfies RevisionStreamSubscription;
    },
  };

  return {
    observation,
    snapshotAsks,
    detailPaths,
    queueSnapshot: (work) => {
      queued.push(work);
    },
    revisionChanged: (revision) => {
      heldStream().onSample({ revision, heads: new Map() });
    },
    revisionCheckFailed: (error) => {
      heldStream().onFailure(error);
    },
    subscriptionCount: () => streamHandlers.length,
    ciFollowUpStream: () => heldStream().ciFollowUps,
    reviewStatesStreamed: async (projects) => {
      const read = reviewStates ?? pageReadsSupplying({}).reviewStates;
      const answers = await Promise.all(
        projects.map(async (project) => {
          const stories = Object.fromEntries(await read(project));
          streamSequence += 1;
          const answer = { stories, serverInstance: "frame" };
          return [project, { ...answer, sequence: streamSequence }] as const;
        }),
      );
      heldStream().onReviewStates({ projects: Object.fromEntries(answers) });
    },
    revisionUnchanged: () => {
      const handlers = heldStream();
      const revision = openedRevision.get(handlers) ?? "";
      handlers.onSample({ revision, heads: new Map() });
    },
    revisionStreamLost: () => {
      heldStream().onLost();
    },
  };
}
