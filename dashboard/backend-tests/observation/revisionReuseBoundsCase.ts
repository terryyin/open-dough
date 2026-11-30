import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { touchedBetweenViaGh } from "../../server/commitsBetween.ts";
import type { CommitRecord } from "../../server/ghCommit.ts";
import type { PinnedTexts } from "../../server/pinnedTexts.ts";
import {
  agentsDirectory,
  asked,
  comparedWith,
  comparisonAnswer as aheadComparison,
  doneDirectory,
  paths,
  repository,
  source,
} from "./revisionReuseComparisonHarness.ts";

export function commitSha(index: number): string {
  return index.toString(16).padStart(40, "0");
}

export function comparisonAnswer(
  status: string,
  commits: readonly string[],
  files: readonly string[],
): string {
  const compared = aheadComparison(
    commits,
    files,
    files.map(() => ""),
  );
  return compared.replace(/^ahead\b/, status);
}

export function boundBetween(
  answer: string,
  recordOf?: (commit: string) => Promise<CommitRecord>,
) {
  const comparison = comparedWith(() => Promise.resolve(answer));
  const commits: string[] = [];
  let established: readonly string[] | null | undefined;
  const touchedBetween: typeof touchedBetweenViaGh = async (...args) => {
    const [comparedRepository, between, , signal] = args;
    const readCommit = (commit: string) => {
      commits.push(commit);
      return recordOf === undefined
        ? Promise.reject(new Error(`commit ${commit} was read`))
        : recordOf(commit);
    };
    established = await comparison.touchedBetween(
      comparedRepository,
      between,
      readCommit,
      signal,
    );
    return established;
  };
  return {
    compared: comparison.compared,
    commits,
    established: () => established,
    touchedBetween,
  };
}

const visitPaths = [
  paths.backlog,
  paths.seed,
  paths.otherSeed,
  paths.plan,
  paths.settings,
];
const visitDirectories = [agentsDirectory, doneDirectory];

export async function readVisit(
  pinned: PinnedTexts,
  revision: string,
): Promise<void> {
  const signal = new AbortController().signal;
  const read = pinned.reader(source, revision, signal);
  const list = pinned.lister(source, revision, signal);
  for (const file of visitPaths) await read(file);
  for (const directory of visitDirectories) await list(directory);
}

export function visitAt(revision: string): string[] {
  return [
    ...visitPaths.map((file) => asked(file, revision)),
    ...visitDirectories.map(
      (directory) => `${repository} listing ${directory}@${revision}`,
    ),
  ];
}

export const filesAt = (label: string) =>
  makeMe.aProjectRevision.labeled(label).please().files;
