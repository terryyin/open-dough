// Read only the completed-story evidence required by shown sidebar rows.
// Launches share one catalog per project, reusing the Board's current catalog.
// This owner never navigates or opens/attaches a session.
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { launchSubject, type LaunchWithState } from "./agentLaunch.ts";
import type { DoneStories } from "./doneStories.ts";
import { useDoneLinkReads } from "./pageReads.tsx";
import { currentPublishedSessions } from "./publishedSessions.ts";
import type { PublishedSource } from "./publishedSource.ts";
import type { PublishedWork } from "./publishedWork.ts";
import {
  catalogNow,
  currentCatalog,
  doneStoryMustBeRecent,
  linkIn,
} from "./recentlyDoneLink.ts";
import { checkIntervalMs } from "./revisionCheckSchedule.ts";
import { sessionKey } from "./sessionReference.ts";
import { withinReadWait } from "./readWaitBound.ts";

type Sources = {
  readonly projects: readonly PublishedSource[];
  readonly work: PublishedWork | undefined;
  readonly selected: string;
};
export const RecentlyDoneLinkSources = createContext<Sources>({
  projects: [],
  selected: "",
  work: undefined,
});

// The project's current published session records, while its work is shown.
export function useCurrentPublishedSessions(sourceId: string) {
  const { work } = useContext(RecentlyDoneLinkSources);
  return currentPublishedSessions(
    work?.source.id === sourceId ? work.publishedSessions : undefined,
    new Date(),
  );
}

type LinkFacts = {
  readonly key: string;
  readonly source: string;
  readonly identity: string;
  readonly recentOnly: boolean;
};

// What linking a shown row reads: its session, project and story identity.
const linkFactsOf = (record: LaunchWithState): LinkFacts[] => {
  const { identity } = launchSubject(record.request);
  return identity === undefined
    ? []
    : [
        {
          key: sessionKey(record.session),
          source: record.request.source,
          identity,
          recentOnly: doneStoryMustBeRecent(record),
        },
      ];
};

// Each shown row's confirmed completed-story link, by row key. A confirmed
// link stays until its project's next catalog answer replaces it, so a
// settled row keeps its link while the context's change reads it again; at
// each check a project is read again only while one of its rows is unlinked.
export function useShownDoneLinks(
  records: readonly LaunchWithState[] | undefined,
) {
  const { projects, selected, work } = useContext(RecentlyDoneLinkSources);
  const reads = useDoneLinkReads();
  // Only the facts a link reads make up the observation context, so detail a
  // retained session's history adds keeps the links already shown.
  const rows = JSON.stringify((records ?? []).flatMap(linkFactsOf));
  const sources = JSON.stringify(projects);
  const shown = work?.done;
  const revision = work?.revision;
  const confirmed = useRef<ReadonlyMap<string, string>>(new Map());
  const [links, setLinks] = useState(confirmed.current);
  const context = JSON.stringify([
    rows,
    sources,
    selected,
    work?.source.id,
    revision,
    shown,
  ]);
  useEffect(() => {
    const listed = JSON.parse(rows) as LinkFacts[];
    if (listed.length === 0) return;
    const configured = JSON.parse(sources) as PublishedSource[];
    const listedKeys = new Set(listed.map(({ key }) => key));
    let alive = true;
    let reading = false;
    const controller = new AbortController();
    const unlinked = (launches: readonly LinkFacts[]) =>
      launches.some(({ key }) => !confirmed.current.has(key));
    const read = async (every: boolean) => {
      if (reading) return;
      reading = true;
      await withinReadWait(controller.signal, async (signal) =>
        Promise.all(
          configured.map(async (source) => {
            const launches = listed.filter((row) => row.source === source.id);
            if (launches.length === 0) return;
            if (!every && !unlinked(launches)) return;
            const catalog = async (): Promise<DoneStories | undefined> => {
              const current = currentCatalog(work, source.id);
              if (current !== undefined) return current;
              // The selected project's Board owns its catalog read and recovery.
              if (source.id === selected) return undefined;
              try {
                return await catalogNow(reads, source, signal);
              } catch {
                return undefined;
              }
            };
            const done = await catalog();
            if (!alive || done?.status !== "catalogued") return;
            const answered = new Map(
              [...confirmed.current].filter(([key]) => listedKeys.has(key)),
            );
            for (const { key, identity, recentOnly } of launches) {
              if (linkIn(done, identity, { recentOnly }) === "linked")
                answered.set(key, identity);
              else answered.delete(key);
            }
            confirmed.current = answered;
            setLinks(answered);
          }),
        ),
      );
      reading = false;
    };
    void read(true);
    const interval = setInterval(() => {
      void read(false);
    }, checkIntervalMs);
    return () => {
      alive = false;
      controller.abort();
      clearInterval(interval);
    };
  }, [context, reads]);
  return links;
}
