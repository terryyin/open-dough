// Board records read from their local Git pin. Provider text, listings and
// history keep their own memo entries and can reuse answers across pins as
// `./pinnedMemo.ts` allows.

import type { PublishedSource } from "../src/publishedSource.ts";
import {
  listRepositoryDirectoryViaGh,
  readRepositoryFileViaGh,
  type ListedFile,
} from "./ghContents.ts";
import { listRepositoryTreeViaGh, type TreeEntry } from "./ghTrees.ts";
import { commitViaGh } from "./ghCommit.ts";
import { lastCommitTimeViaGh } from "./ghCommitTime.ts";
import {
  commitChangeOf,
  findAddition,
  listPathCommitsViaGh,
  type ProfileAddition,
} from "./ghProfileAddition.ts";
import { touchedBetweenViaGh } from "./commitsBetween.ts";
import { HeardRevisions } from "./heardRevisions.ts";
import { PinnedMemo } from "./pinnedMemo.ts";
import { recalledAsJson, type RevisionMemo } from "./revisionMemo.ts";
import {
  hasLocalRecordRevision,
  recordDirectoryAt,
  recordTextAt,
} from "./localPinnedRecords.ts";

// A file a pinned directory listing names, by its repository path, with the
// sha of its Git blob.
export type ListedPath = { readonly path: string; readonly sha: string };

// One repository file at a resolved revision. GitHub answers it unless the
// caller supplies the read this process should use instead.
export type RepositoryFileRead = (
  repository: string,
  path: string,
  revision: string,
  signal: AbortSignal,
) => Promise<string>;

// Provider text already retained at this path cannot answer a local Git read.
const localRecordEntry = (path: string) => `${path}\0local-record`;

export class PinnedTexts extends PinnedMemo {
  private readonly verifiedTrunks = new HeardRevisions(
    (source) => `${source.id}\0${source.repository}\0${source.ref}`,
  );

  // Supplying a provider file or listing reader retains the provider record
  // route for callers that own those dependencies.
  constructor(
    memo: RevisionMemo,
    private readonly readFile: RepositoryFileRead = readRepositoryFileViaGh,
    touchedBetween: typeof touchedBetweenViaGh = touchedBetweenViaGh,
    private readonly listDirectory: typeof listRepositoryDirectoryViaGh = listRepositoryDirectoryViaGh,
    private readonly commitTime: typeof lastCommitTimeViaGh = lastCommitTimeViaGh,
    private readonly listPathCommits: typeof listPathCommitsViaGh = listPathCommitsViaGh,
    readCommit: typeof commitViaGh = commitViaGh,
    private readonly records: "local" | "provider" = readFile ===
      readRepositoryFileViaGh && listDirectory === listRepositoryDirectoryViaGh
      ? "local"
      : "provider",
  ) {
    super(memo, touchedBetween, readCommit);
  }

  override namedByRef(source: PublishedSource, revision: string): void {
    this.verifiedTrunks.named(source, revision);
    super.namedByRef(source, revision);
  }

  wasVerifiedByRef(source: PublishedSource, revision: string): boolean {
    return this.verifiedTrunks.has(source, revision);
  }

  // Verified backlog and profile text share the local reader's memo.
  override remember(
    source: PublishedSource,
    revision: string,
    path: string,
    text: string,
  ): void {
    const entry = this.records === "local" ? localRecordEntry(path) : path;
    super.remember(source, revision, entry, text);
  }

  // A heard pin still uses the local route if its objects become unreadable.
  async usesLocalRecords(
    source: PublishedSource,
    revision: string,
    signal: AbortSignal,
  ): Promise<boolean> {
    return (
      this.retainedAt(source, revision) ||
      hasLocalRecordRevision(source, revision, signal)
    );
  }

  reader(source: PublishedSource, revision: string, signal: AbortSignal) {
    if (this.records === "provider")
      return this.providerReader(source, revision, signal);
    return (path: string): Promise<string> =>
      this.recalled(source, revision, localRecordEntry(path), () =>
        recordTextAt(source, revision, path, signal),
      );
  }

  // Intent still uses GitHub here.
  providerReader(
    source: PublishedSource,
    revision: string,
    signal: AbortSignal,
  ) {
    return (path: string): Promise<string> => {
      const read = () =>
        this.readFile(source.repository, path, revision, signal);
      if (path === source.backlogPath) {
        return this.recalled(source, revision, path, read);
      }
      return this.recalledOrUnchanged(source, revision, path, signal, read);
    };
  }

  // One file at the revision the source's ref just named to this process,
  // remembered at that revision and never compared with another: the
  // feedback maintenance check (`./feedbackMaintenanceCheck.ts`) asks
  // `readFile` for it once per revision.
  namedRevisionText(
    source: PublishedSource,
    revision: string,
    path: string,
    signal: AbortSignal,
  ): Promise<string> {
    this.heardNamed(source, revision);
    return this.recalled(source, revision, path, () =>
      this.readFile(source.repository, path, revision, signal),
    );
  }

  // A directory entry ends with a slash, distinct from every file entry.
  lister(source: PublishedSource, revision: string, signal: AbortSignal) {
    if (this.records === "provider")
      return this.providerLister(source, revision, signal);
    return (directory: string): Promise<readonly ListedFile[]> =>
      recalledAsJson(
        (read) =>
          this.recalled(
            source,
            revision,
            localRecordEntry(`${directory}/`),
            read,
          ),
        () => recordDirectoryAt(source, revision, directory, signal),
      );
  }

  private providerLister(
    source: PublishedSource,
    revision: string,
    signal: AbortSignal,
  ) {
    return (directory: string): Promise<readonly ListedFile[]> =>
      this.recalledOrUnchangedJson(
        source,
        revision,
        `${directory}/`,
        signal,
        () =>
          this.listDirectory(source.repository, directory, revision, signal),
      );
  }

  // A nested Git tree under a location path at a commit, remembered under the
  // path with a trailing NUL and `tree`, which no file path ever has.
  treeLister(source: PublishedSource, revision: string, signal: AbortSignal) {
    return (directory: string): Promise<readonly TreeEntry[]> =>
      this.recalledOrUnchangedJson(
        source,
        revision,
        `${directory}\0tree`,
        signal,
        () =>
          listRepositoryTreeViaGh(
            source.repository,
            directory,
            revision,
            signal,
          ),
      );
  }

  // A listed file's local text is recalled by path from its pin. The
  // provider listing can reuse text by blob SHA across revisions.
  blobReader(source: PublishedSource, revision: string, signal: AbortSignal) {
    if (this.records === "local") {
      const read = this.reader(source, revision, signal);
      return ({ path }: ListedPath): Promise<string> => read(path);
    }
    return ({ path, sha }: ListedPath): Promise<string> =>
      this.blobRecalled(source, revision, sha, () =>
        this.readFile(source.repository, path, revision, signal),
      );
  }

  // When a path was last committed as of a commit, remembered the same way:
  // the history behind a commit never changes either. Kept under the path
  // with a trailing NUL, which no file path ever has.
  committer(source: PublishedSource, revision: string, signal: AbortSignal) {
    return (path: string): Promise<string> =>
      this.recalledOrUnchanged(
        source,
        revision,
        `${path}\0committed`,
        signal,
        () => this.commitTime(source.repository, path, revision, signal),
      );
  }

  // Which commit added a profile's current allocation as of a commit, and
  // who committed it, remembered the same way under the path with a trailing
  // NUL: each assignment keeps its own addition, whoever else the same human
  // credits. The path's history as of the commit is remembered the same way,
  // and each walked commit's change to the path is derived from that commit's
  // remembered record. So a walk a failure ended asks GitHub again only from
  // the step that failed, and a later revision's walk asks only for its list.
  adder(source: PublishedSource, revision: string, signal: AbortSignal) {
    const recordOf = this.commitRecorder(source, revision, signal);
    return (path: string): Promise<ProfileAddition> =>
      this.recalledOrUnchangedJson(
        source,
        revision,
        `${path}\0added`,
        signal,
        async () =>
          findAddition(
            await this.recalledOrUnchangedJson(
              source,
              revision,
              `${path}\0history`,
              signal,
              () =>
                this.listPathCommits(source.repository, path, revision, signal),
            ),
            async (commit) => commitChangeOf(await recordOf(commit), path),
          ),
      );
  }
}
