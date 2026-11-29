// Pinned provider reads and the comparison and commit replies used by the reuse cases.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { onTestFinished } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { touchedBetweenViaGh } from "../../server/commitsBetween.ts";
import { comparisonViaGh } from "../../server/containmentRead.ts";
import {
  commitViaGh,
  type CommitFile,
  type CommitRecord,
} from "../../server/ghCommit.ts";
import { lastCommitTimeViaGh } from "../../server/ghCommitTime.ts";
import { GhFailure } from "../../server/ghFailure.ts";
import {
  listRepositoryDirectoryViaGh,
  type ListedFile,
} from "../../server/ghContents.ts";
import {
  PinnedTexts,
  type RepositoryFileRead,
} from "../../server/pinnedTexts.ts";
import { RetainedAnswers } from "../../server/retainedAnswers.ts";
import { RevisionMemo } from "../../server/revisionMemo.ts";

export const revisionA = "a7e1a4c0d19f4e2a8c6b0d3e5f7a9c1b2d4e6f80";
export const revisionB = "b7e1a4c0d19f4e2a8c6b0d3e5f7a9c1b2d4e6f80";
export const betweenCommit = "f2".repeat(20);
export const source = makeMe.aPublishedSource.openDough.please();
export const paths = makeMe.aProjectRevision.paths;
export const repository = source.repository;
export const agentsDirectory = paths.profile.slice(
  0,
  paths.profile.lastIndexOf("/"),
);
export const doneDirectory = paths.done.slice(0, paths.done.lastIndexOf("/"));
export type ComparisonCall = {
  repository: string;
  base: string;
  head: string;
  perPage: number;
};

function temporaryDirectory(): string {
  const directory = mkdtempSync(path.join(tmpdir(), "revision-compared-"));
  onTestFinished(() => {
    rmSync(directory, { recursive: true, force: true });
  });
  return directory;
}

function blobSha(filePath: string): string {
  let hash = 2166136261;
  for (let index = 0; index < filePath.length; index += 1) {
    hash ^= filePath.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, "0");
  return (hex + hex + hex + hex + hex).slice(0, 40);
}

export function asked(filePath: string, revision: string): string {
  return `${repository} ${filePath}@${revision}`;
}

// The provider comparison lists commit SHAs, changed paths, and former names.
export function comparisonAnswer(
  commits: readonly string[],
  filenames: readonly string[] = [],
  previousFilenames: readonly string[] = [],
): string {
  return [
    "ahead",
    String(commits.length),
    ...commits,
    ...filenames,
    ...previousFilenames,
    "",
  ].join("\n");
}

export function modified(filename: string): CommitFile {
  return { filename, status: "modified", previousFilename: null };
}

export function renamed(
  filename: string,
  previousFilename: string,
): CommitFile {
  return { filename, status: "renamed", previousFilename };
}

export function commitTouching(
  sha: string,
  files: readonly CommitFile[] = [modified("src/app.ts")],
): CommitRecord {
  return {
    sha,
    committerName: "Fixture Committer",
    committedAt: "2026-11-27T12:00:00Z",
    login: null,
    avatar: null,
    files,
    whole: true,
  };
}

type RevisionFiles = ReadonlyMap<string, Readonly<Record<string, string>>>;

function trackingUpstream(byRevision: RevisionFiles): {
  readonly calls: string[];
  readonly readFile: RepositoryFileRead;
  readonly listDirectory: typeof listRepositoryDirectoryViaGh;
} {
  const calls: string[] = [];
  const readFile: RepositoryFileRead = (
    readRepository,
    filePath,
    fileRevision,
  ) => {
    calls.push(`${readRepository} ${filePath}@${fileRevision}`);
    const text = byRevision.get(fileRevision)?.[filePath];
    return text === undefined
      ? Promise.reject(new GhFailure({ kind: "http", status: 404 }))
      : Promise.resolve(text);
  };
  const listDirectory = ((
    ...args: Parameters<typeof listRepositoryDirectoryViaGh>
  ) => {
    const [, directory, fileRevision] = args;
    calls.push(`${repository} listing ${directory}@${fileRevision}`);
    const files = byRevision.get(fileRevision) ?? {};
    const prefix = `${directory}/`;
    const listed: ListedFile[] = Object.keys(files)
      .filter(
        (filePath) =>
          filePath.startsWith(prefix) &&
          !filePath.slice(prefix.length).includes("/"),
      )
      .sort()
      .map((filePath) => ({
        name: filePath.slice(prefix.length),
        sha: blobSha(filePath),
      }));
    return Promise.resolve(listed);
  }) satisfies typeof listRepositoryDirectoryViaGh;
  return { calls, readFile, listDirectory };
}

export function comparedWith(readComparison: () => Promise<string>): {
  readonly compared: ComparisonCall[];
  readonly touchedBetween: typeof touchedBetweenViaGh;
} {
  const compared: ComparisonCall[] = [];
  const compare = ((...args: Parameters<typeof comparisonViaGh>) => {
    const [comparedRepository, between, query] = args;
    compared.push({
      repository: comparedRepository,
      base: between.base,
      head: between.head,
      perPage: query.perPage,
    });
    return readComparison();
  }) satisfies typeof comparisonViaGh;
  const touchedBetween = ((...args: Parameters<typeof touchedBetweenViaGh>) => {
    const [comparedRepository, between, recordOf, signal] = args;
    return touchedBetweenViaGh(
      comparedRepository,
      between,
      recordOf,
      signal,
      compare,
    );
  }) satisfies typeof touchedBetweenViaGh;
  return { compared, touchedBetween };
}

export function readingCommits(
  records: ReadonlyMap<string, CommitRecord>,
  commits: string[],
): typeof commitViaGh {
  return (...args) => {
    const [, commit] = args;
    commits.push(commit);
    const record = records.get(commit);
    return record === undefined
      ? Promise.reject(new GhFailure({ kind: "no-commit" }))
      : Promise.resolve(record);
  };
}

export function heldCommit(
  record: CommitRecord,
  commits: string[],
): {
  readonly arrived: Promise<void>;
  readonly release: () => void;
  readonly read: typeof commitViaGh;
} {
  let noteArrival: () => void = () => undefined;
  const arrived = new Promise<void>((resolve) => {
    noteArrival = resolve;
  });
  let noteRelease: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    noteRelease = resolve;
  });
  const read: typeof commitViaGh = (...args) => {
    const [, commit] = args;
    commits.push(commit);
    noteArrival();
    return released.then(() => ({ ...record, sha: commit }));
  };
  return {
    arrived,
    release: () => {
      noteRelease();
    },
    read,
  };
}

export function pinsFor(
  byRevision: RevisionFiles,
  touchedBetween: typeof touchedBetweenViaGh,
  readCommit: typeof commitViaGh,
): {
  readonly pinned: PinnedTexts;
  readonly calls: string[];
} {
  const upstream = trackingUpstream(byRevision);
  const pinned = new PinnedTexts(
    new RevisionMemo(new RetainedAnswers({ directory: temporaryDirectory() })),
    upstream.readFile,
    touchedBetween,
    upstream.listDirectory,
    lastCommitTimeViaGh,
    readCommit,
  );
  return { pinned, calls: upstream.calls };
}

export function oneComparison(): ComparisonCall {
  return { repository, base: revisionA, head: revisionB, perPage: 10 };
}
