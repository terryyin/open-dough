// Board records are read at their local Git pin. The adding commit's
// GitHub account is looked up separately.

import type { PublishedSource } from "../src/publishedSource.ts";
import { CommitRecordReads } from "./commitRecordRead.ts";
import { commitViaGh } from "./ghCommit.ts";
import {
  profileAdditionAt,
  type ProfileAddition,
} from "./localProfileAddition.ts";
import { HeardRevisions } from "./heardRevisions.ts";
import { recalledAsJson, type RevisionMemo } from "./revisionMemo.ts";
import {
  hasLocalRecordRevision,
  PinnedRecordFailure,
  recordDirectoryAt,
  recordTextAt,
  recordTextsOf,
} from "./localPinnedRecords.ts";

// A file a pinned directory listing names, by its repository path, with the
// sha of its Git blob.
export type ListedPath = { readonly path: string; readonly sha: string };

// Provider text already retained at this path cannot answer a local Git read.
const localRecordEntry = (path: string) => `${path}\0local-record`;

function entryKey(source: PublishedSource, revision: string, entry: string) {
  return `${source.repository}\0${revision}\0${entry}`;
}

export class PinnedTexts {
  private readonly heard = new HeardRevisions();
  private readonly verifiedTrunks = new HeardRevisions(
    (source) => `${source.id}\0${source.repository}\0${source.ref}`,
  );
  private readonly commitRecords: CommitRecordReads;

  constructor(private readonly memo: RevisionMemo) {
    this.commitRecords = new CommitRecordReads(memo, commitViaGh);
  }

  // Retained answers from other processes are eligible at pins this process heard.
  heardNamed(source: PublishedSource, revision: string): void {
    this.heard.named(source, revision);
  }

  namedByRef(source: PublishedSource, revision: string): void {
    this.verifiedTrunks.named(source, revision);
    this.heardNamed(source, revision);
  }

  wasVerifiedByRef(source: PublishedSource, revision: string): boolean {
    return this.verifiedTrunks.has(source, revision);
  }

  // Verified backlog and profile text share the local reader's memo.
  remember(
    source: PublishedSource,
    revision: string,
    path: string,
    text: string,
  ): void {
    this.memo.kept(entryKey(source, revision, localRecordEntry(path)), text);
  }

  // A heard pin still uses the local route if its objects become unreadable.
  async usesLocalRecords(
    source: PublishedSource,
    revision: string,
    signal: AbortSignal,
  ): Promise<boolean> {
    return (
      this.heard.has(source, revision) ||
      hasLocalRecordRevision(source, revision, signal)
    );
  }

  reader(
    source: PublishedSource,
    revision: string,
    signal: AbortSignal,
    { requireReadable = false } = {},
  ) {
    return async (path: string): Promise<string> => {
      const entry = localRecordEntry(path);
      const read = () => recordTextAt(source, revision, path, signal);
      if (!requireReadable) return this.recalled(source, revision, entry, read);
      // Launch authority requires readable local bytes even at a retained pin.
      const text = await read();
      const recalled = await this.recalled(source, revision, entry, () =>
        Promise.resolve(text),
      );
      if (recalled !== text) this.remember(source, revision, path, text);
      return text;
    };
  }

  // A directory entry ends with a slash, distinct from every file entry.
  lister(source: PublishedSource, revision: string, signal: AbortSignal) {
    return (directory: string) =>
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

  // A listed file's local text is recalled by path from its pin.
  blobReader(source: PublishedSource, revision: string, signal: AbortSignal) {
    const read = this.reader(source, revision, signal);
    return ({ path }: ListedPath): Promise<string> => read(path);
  }

  // Listed files with their local texts, in the order asked: those kept at
  // their paths, and the rest from one read by blob ID, each then kept at its
  // path.
  listReader(source: PublishedSource, revision: string, signal: AbortSignal) {
    return async (
      files: readonly ListedPath[],
    ): Promise<{ file: ListedPath; text: string }[]> => {
      const key = ({ path }: ListedPath) =>
        entryKey(source, revision, localRecordEntry(path));
      const heard = this.heard.has(source, revision);
      const held = files.map((file) => ({
        file,
        text: this.memo.held(key(file), heard),
      }));
      const read = await recordTextsOf(
        source,
        held.flatMap(({ file, text }) =>
          text === undefined ? [file.sha] : [],
        ),
        signal,
      );
      return held.map(({ file, text }) => {
        if (text !== undefined) return { file, text };
        const fresh = read.get(file.sha);
        if (fresh === undefined) throw new PinnedRecordFailure("unavailable");
        this.memo.kept(key(file), fresh);
        return { file, text: fresh };
      });
    };
  }

  // Keep local attribution separate from entries retained by earlier readers.
  adder(source: PublishedSource, revision: string, signal: AbortSignal) {
    return (path: string): Promise<ProfileAddition> =>
      recalledAsJson(
        (read) => this.recalled(source, revision, `${path}\0local-added`, read),
        async () => {
          const addition = await profileAdditionAt(
            source,
            revision,
            path,
            signal,
          );
          if (addition === null) return null;
          const { login, avatar } = await this.commitRecords.read(
            source.repository,
            addition.commit,
            this.heard.has(source, revision),
            signal,
          );
          return { ...addition, login, avatar };
        },
      );
  }

  private recalled(
    source: PublishedSource,
    revision: string,
    entry: string,
    read: () => Promise<string>,
  ): Promise<string> {
    return this.memo.recalled(
      entryKey(source, revision, entry),
      this.heard.has(source, revision),
      read,
    );
  }
}
