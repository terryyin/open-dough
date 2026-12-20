// The Done history a sessions read names, spelled once for the browser that
// asks and the server that answers. `history` lists short keys, each a hash of
// a project and one of its stories or one session's reporting reference.
// `latest` asks for that many newest Done sessions over all projects. Views
// select what they show by full identity, so two names sharing a key only
// bring a session nobody shows.

import { storyOf } from "./agentLaunch.ts";
import type { LaunchRecord, LaunchWithState } from "./launchRecord.ts";
import { reportingReferenceOf } from "./sessionListing.ts";

export type SessionHistory = {
  readonly keys: ReadonlySet<string>;
  readonly latest: number;
};

// What a read naming no history asks for: the open sessions and the counts.
export const noHistory: SessionHistory = { keys: new Set(), latest: 0 };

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

// Every key of the sessions about a story or reporting under a reference.
export const historyKeysNaming = (
  sourceId: string,
  {
    identity,
    reference,
  }: {
    readonly identity: string | undefined;
    readonly reference: string | undefined;
  },
): readonly string[] => [
  ...(identity === undefined ? [] : [storyHistoryKey(sourceId, identity)]),
  ...(reference === undefined
    ? []
    : [referenceHistoryKey(sourceId, reference)]),
];

// Every key that names `session`.
export const historyKeysOf = (
  session: Pick<LaunchRecord, "request"> &
    Pick<LaunchWithState, "reportingReference">,
): readonly string[] =>
  historyKeysNaming(session.request.source, {
    identity: storyOf(session.request),
    reference: reportingReferenceOf(session),
  });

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

// The history `query` names.
export function sessionHistoryFrom(
  query: URLSearchParams,
): SessionHistory | MisnamedHistory {
  const named = query.getAll(historyParameter);
  const counted = query.getAll(latestParameter);
  if (named.length > 1 || counted.length > 1) return "malformed";
  const [text] = named;
  const [count] = counted;
  if (text === undefined && count === undefined) return noHistory;
  const keys = text === undefined ? new Set<string>() : historyKeysFrom(text);
  if (typeof keys === "string") return keys;
  if (count !== undefined && !/^[1-9]\d*$/.test(count)) return "malformed";
  const latest = Number(count ?? 0);
  return latest > latestLimit ? "oversized" : { keys, latest };
}
