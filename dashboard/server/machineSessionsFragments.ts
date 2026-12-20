// Reuse a listing while its stored record and observed state match.
// Hash the ordered listing digests and visible fields only, so one revision
// covers every listing whatever history a viewer names. Each viewer's answer
// holds the open sessions and the Done ones its history names.

import { createHash } from "node:crypto";
import {
  doneSessionsOf,
  isOpen,
  type AttemptObservation,
  type LaunchWithState,
} from "../src/agentLaunch.ts";
import { attemptsNeedingAttention } from "../src/launchAttemptSelection.ts";
import { historyKeysOf, type SessionHistory } from "../src/sessionHistory.ts";
import { sessionListing } from "../src/sessionListing.ts";
import { sessionKey } from "../src/sessionReference.ts";

const digestOf = (text: string) =>
  createHash("sha256").update(text).digest("hex");

// What an entry adds to its kept record when observed.
const observedKeys: ReadonlySet<string> = new Set([
  "workspaceState",
  "sessionState",
] satisfies (keyof LaunchWithState)[]);

const factsOf = (entry: LaunchWithState) =>
  JSON.stringify(
    [...observedKeys].map((key) => (entry as Record<string, unknown>)[key]),
  );

// A serialization and its digest.
type Serialized = { readonly json: string; readonly digest: string };

const serialized = (value: unknown): Serialized => {
  const json = JSON.stringify(value);
  return { json, digest: digestOf(json) };
};

type HeldEntry = {
  readonly entry: LaunchWithState;
  readonly facts: string;
  readonly listing: Serialized & { readonly key: string };
  // The history keys naming a Done session; undefined for an open one.
  readonly doneKeys: readonly string[] | undefined;
};

// Whether two entries hold the same kept record's values, key for key in the
// same order, apart from their observed facts.
function sameKept(a: LaunchWithState, b: LaunchWithState): boolean {
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  return aKeys.every((key, index) => {
    if (bKeys[index] !== key) return false;
    return (
      observedKeys.has(key) ||
      (a as Record<string, unknown>)[key] ===
        (b as Record<string, unknown>)[key]
    );
  });
}

// How many Done sessions each project keeps, whatever history is named. A
// project keeping none is absent.
function doneCountsOf(
  records: readonly LaunchWithState[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const record of records) {
    if (isOpen(record)) continue;
    const { source } = record.request;
    counts[source] = (counts[source] ?? 0) + 1;
  }
  return counts;
}

// An answer's records by session key and listing, and its other fields.
export type AnswerParts = {
  readonly entries: readonly { readonly key: string; readonly json: string }[];
  readonly fields: Readonly<Record<string, unknown>>;
};

export type AnswerFragments = {
  readonly revision: string;
  // What a viewer naming `history` is shown: every open session and the named
  // Done ones, or every session when the viewer names none.
  readonly partsFor: (history?: SessionHistory) => AnswerParts;
  // That viewer's whole answer, led by the revision.
  readonly serialized: (history?: SessionHistory) => string;
};

export class SessionsAnswerFragments {
  private entries = new Map<string, HeldEntry>();

  overview({
    records,
    ...rest
  }: Readonly<Record<string, unknown>> & {
    readonly records: readonly LaunchWithState[];
    readonly attempts: readonly AttemptObservation[];
  }): AnswerFragments {
    const previous = this.entries;
    const entries = new Map<string, HeldEntry>();
    const held = records.map((entry) => {
      const key = sessionKey(entry.session);
      const facts = factsOf(entry);
      const before = previous.get(key);
      const kept =
        before !== undefined &&
        before.facts === facts &&
        sameKept(before.entry, entry)
          ? before
          : {
              entry,
              facts,
              listing: { key, ...serialized(sessionListing(entry)) },
              doneKeys: isOpen(entry) ? undefined : historyKeysOf(entry),
            };
      entries.set(key, kept);
      return kept;
    });
    this.entries = entries;
    const attending = attemptsNeedingAttention(rest.attempts);
    const fields = {
      ...rest,
      attempts: rest.attempts.filter((attempt) => attending.has(attempt)),
      doneCounts: doneCountsOf(records),
    };
    const tail = JSON.stringify(fields);
    const revision = digestOf(
      held.map(({ listing }) => listing.digest).join("") + tail,
    );
    // The Done sessions' keys, newest completion first, ordered on first need.
    let newest: readonly string[] | undefined;
    const partsFor = (history?: SessionHistory): AnswerParts => {
      if (history === undefined)
        return { entries: held.map(({ listing }) => listing), fields };
      if (history.latest > 0)
        newest ??= (doneSessionsOf(records) ?? []).map(({ session }) =>
          sessionKey(session),
        );
      const latest = new Set(newest?.slice(0, history.latest));
      const shown = held.filter(
        ({ doneKeys, listing }) =>
          doneKeys === undefined ||
          latest.has(listing.key) ||
          doneKeys.some((key) => history.keys.has(key)),
      );
      return { entries: shown.map(({ listing }) => listing), fields };
    };
    return {
      revision,
      partsFor,
      serialized: (history) =>
        `{"revision":${JSON.stringify(revision)},"records":[${partsFor(history)
          .entries.map(({ json }) => json)
          .join(",")}],${tail.slice(1)}`,
    };
  }
}
