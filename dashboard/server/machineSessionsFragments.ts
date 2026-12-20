// Reuse a listing while its stored record and observed state match.
// Hash the ordered listing digests and visible fields only. Assemble
// the full overview lazily for viewers without a usable base.

import { createHash } from "node:crypto";
import type {
  AttemptObservation,
  LaunchWithState,
} from "../src/agentLaunch.ts";
import { attemptsNeedingAttention } from "../src/launchAttemptSelection.ts";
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

// An answer's records by session key and listing, and its other fields.
export type AnswerParts = {
  readonly entries: readonly { readonly key: string; readonly json: string }[];
  readonly fields: Readonly<Record<string, unknown>>;
};

export type AnswerFragments = {
  readonly revision: string;
  readonly parts: AnswerParts;
  // The whole answer, led by its revision, put together on first need.
  readonly serialized: () => string;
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
    const listings = records.map((entry) => {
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
            };
      entries.set(key, kept);
      return kept.listing;
    });
    this.entries = entries;
    const attending = attemptsNeedingAttention(rest.attempts);
    const fields = {
      ...rest,
      attempts: rest.attempts.filter((attempt) => attending.has(attempt)),
    };
    const tail = JSON.stringify(fields);
    const revision = digestOf(
      listings.map(({ digest }) => digest).join("") + tail,
    );
    let whole: string | undefined;
    return {
      revision,
      parts: { entries: listings, fields },
      serialized: () => {
        whole ??= `{"revision":${JSON.stringify(revision)},"records":[${listings.map(({ json }) => json).join(",")}],${tail.slice(1)}`;
        return whole;
      },
    };
  }
}
