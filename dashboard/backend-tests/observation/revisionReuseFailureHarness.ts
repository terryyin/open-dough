// Failure scenarios choose when a provider comparison answers or fails.

import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { touchedBetweenViaGh } from "../../server/commitsBetween.ts";
import type { commitViaGh, CommitRecord } from "../../server/ghCommit.ts";
import { GhFailure } from "../../server/ghFailure.ts";
import {
  agentsDirectory,
  doneDirectory,
  paths,
  pinsFor,
  readingCommits,
  comparedWith,
  repository,
  revisionA,
  revisionB,
  source,
  type ComparisonCall,
} from "./revisionReuseComparisonHarness.ts";

export {
  agentsDirectory,
  betweenCommit,
  commitTouching,
  comparisonAnswer,
  doneDirectory,
  oneComparison,
  paths,
  repository,
  revisionA,
  revisionB,
  source,
} from "./revisionReuseComparisonHarness.ts";

export const answeredFromFile = [
  `${repository} ${paths.backlog}@${revisionB}`,
  `${repository} ${paths.seed}@${revisionB}`,
];

export type ComparisonAccount = {
  readonly compared: ComparisonCall[];
  readonly commits: string[];
  readonly touchedBetween: typeof touchedBetweenViaGh;
  readonly readCommit: typeof commitViaGh;
  use(step: () => Promise<string>): void;
};

function accountFor(
  records: ReadonlyMap<string, CommitRecord>,
): ComparisonAccount {
  const commits: string[] = [];
  let step: () => Promise<string> = () =>
    Promise.reject(new GhFailure({ kind: "failed" }));
  const comparison = comparedWith(() => step());
  return {
    ...comparison,
    commits,
    readCommit: readingCommits(records, commits),
    use(next) {
      step = next;
    },
  };
}

export async function moved(label: string, records: Map<string, CommitRecord>) {
  const files = makeMe.aProjectRevision.labeled(label).please().files;
  const account = accountFor(records);
  const { pinned, calls } = pinsFor(
    new Map([
      [revisionA, files],
      [revisionB, files],
    ]),
    account.touchedBetween,
    account.readCommit,
  );
  const signal = new AbortController().signal;
  pinned.answeredBacklog(source, revisionA);
  pinned.heardNamed(source, revisionA);
  const readAtA = pinned.reader(source, revisionA, signal);
  const listAtA = pinned.lister(source, revisionA, signal);
  await readAtA(paths.backlog);
  await readAtA(paths.seed);
  await readAtA(paths.otherSeed);
  await readAtA(paths.plan);
  await listAtA(agentsDirectory);
  await listAtA(doneDirectory);
  calls.length = 0;
  pinned.namedByRef(source, revisionB);
  return {
    files,
    account,
    calls,
    signal,
    pinned,
    read: pinned.reader(source, revisionB, signal),
    list: pinned.lister(source, revisionB, signal),
  };
}

export function hold(
  account: ComparisonAccount,
  text: string,
): { release(): void } {
  let open = (): void => undefined;
  const released = new Promise<void>((resolve) => {
    open = () => {
      resolve();
    };
  });
  account.use(() => released.then(() => text));
  return {
    release() {
      open();
    },
  };
}
