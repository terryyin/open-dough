// The Done history a sessions read names, spelled once for the browser that
// asks and the server that answers. `history` lists short keys, each a hash of
// a project and one of its stories or one session's reporting reference.
// `latest` asks for that many newest Done sessions over all projects. Views
// select what they show by full identity, so two names sharing a key only
// bring a session nobody shows.

import { isOpen, launchSubject } from "./agentLaunch.ts";
import type { LaunchRecord, LaunchWithState } from "./launchRecord.ts";
import { reportingReferenceOf } from "./sessionListing.ts";

export type SessionHistory = {
  readonly keys: ReadonlySet<string>;
  readonly latest: number;
};

const historyParameter = "history";
const latestParameter = "latest";

// A thousand keys take 8 kB of the 16 kB Node reads of a request's headers.
export const historyKeysLimit = 1_000;
export const latestLimit = 100_000;

const keyLength = 7;
const keySeparator = ".";
const keyPattern = new RegExp(`^[0-9a-z]{${String(keyLength)}}$`);

// FNV-1a over the name's UTF-16 code units, in a fixed width.
function historyKey(...name: readonly string[]): string {
  let hash = 0x811c9dc5;
  for (const unit of JSON.stringify(name).split(""))
    hash = Math.imul(hash ^ unit.charCodeAt(0), 0x01000193);
  return (hash >>> 0).toString(36).padStart(keyLength, "0");
}

export const storyHistoryKey = (sourceId: string, identity: string) =>
  historyKey("story", sourceId, identity);

export const referenceHistoryKey = (sourceId: string, reference: string) =>
  historyKey("reference", sourceId, reference);

// Every key that names `session`.
export function historyKeysOf(session: LaunchWithState): readonly string[] {
  const { source } = session.request;
  const { identity } = launchSubject(session.request);
  const reference = reportingReferenceOf(session);
  return [
    ...(identity === undefined ? [] : [storyHistoryKey(source, identity)]),
    ...(reference === undefined
      ? []
      : [referenceHistoryKey(source, reference)]),
  ];
}

// How many Done sessions each project keeps, whatever history is named. A
// project keeping none is absent.
export function doneCountsOf(
  records: readonly LaunchRecord[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const record of records) {
    if (isOpen(record)) continue;
    const { source } = record.request;
    counts[source] = (counts[source] ?? 0) + 1;
  }
  return counts;
}

// The keys as one parameter value, the same for the same set.
const historyKeysText = (keys: ReadonlySet<string>) =>
  [...keys].toSorted().join(keySeparator);

type MisnamedHistory = "malformed" | "oversized";

function historyKeysFrom(text: string): ReadonlySet<string> | MisnamedHistory {
  if (text.length > historyKeysLimit * (keyLength + keySeparator.length))
    return "oversized";
  const keys = text.split(keySeparator);
  if (!keys.every((key) => keyPattern.test(key))) return "malformed";
  return keys.length > historyKeysLimit ? "oversized" : new Set(keys);
}

// The query parameters naming `history`; none when it names nothing.
export function sessionHistoryQuery({
  keys,
  latest,
}: SessionHistory): URLSearchParams {
  const query = new URLSearchParams();
  if (keys.size > 0) query.set(historyParameter, historyKeysText(keys));
  if (latest > 0) query.set(latestParameter, String(latest));
  return query;
}

// The history `query` names, or undefined when it names none.
export function sessionHistoryFrom(
  query: URLSearchParams,
): SessionHistory | MisnamedHistory | undefined {
  const named = query.getAll(historyParameter);
  const counted = query.getAll(latestParameter);
  if (named.length > 1 || counted.length > 1) return "malformed";
  const [text] = named;
  const [count] = counted;
  if (text === undefined && count === undefined) return undefined;
  const keys = text === undefined ? new Set<string>() : historyKeysFrom(text);
  if (typeof keys === "string") return keys;
  if (count !== undefined && !/^[1-9]\d*$/.test(count)) return "malformed";
  const latest = Number(count ?? 0);
  return latest > latestLimit ? "oversized" : { keys, latest };
}
