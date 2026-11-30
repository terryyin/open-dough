import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { CommitRecordReads } from "../../server/commitRecordRead.ts";
import type { CommitRecord, commitViaGh } from "../../server/ghCommit.ts";
import { RetainedAnswers } from "../../server/retainedAnswers.ts";
import { RevisionMemo } from "../../server/revisionMemo.ts";

const source = makeMe.aPublishedSource.openDough.please();

function retainedAnswers() {
  const directory = mkdtempSync(path.join(tmpdir(), "commit-record-sharing-"));
  onTestFinished(() => {
    rmSync(directory, { recursive: true, force: true });
  });
  return new RetainedAnswers({ directory });
}

const adding = "2c".repeat(20);
const record: CommitRecord = {
  sha: adding,
  committerName: "Fixture Committer",
  committedAt: "2026-11-27T12:00:00Z",
  login: "known-allocator",
  avatar: null,
  files: [],
  whole: true,
};

function heldLookup(answer: CommitRecord) {
  let noteArrival: () => void = () => undefined;
  const arrived = new Promise<void>((resolve) => {
    noteArrival = resolve;
  });
  let release: () => void = () => undefined;
  const pending = new Promise<CommitRecord>((resolve) => {
    release = () => {
      resolve(answer);
    };
  });
  onTestFinished(release);
  const lookup = vi.fn<typeof commitViaGh>(() => {
    noteArrival();
    return pending;
  });
  return { arrived, release, lookup };
}

test("one departing waiter leaves the adding-commit lookup running for another", async () => {
  const { lookup, release } = heldLookup(record);
  const commits = new CommitRecordReads(
    new RevisionMemo(retainedAnswers()),
    lookup,
  );
  const leaving = new AbortController();
  const departed = commits.read(
    source.repository,
    adding,
    false,
    leaving.signal,
  );
  const staying = commits.read(
    source.repository,
    adding,
    false,
    new AbortController().signal,
  );
  leaving.abort();

  await expect(departed).rejects.toBe(leaving.signal.reason);
  expect(lookup.mock.calls[0]?.[2].aborted).toBe(false);
  release();
  await expect(staying).resolves.toEqual(record);
  expect(lookup.mock.calls.map(([, sha]) => sha)).toEqual([adding]);
});

test("a later waiter asks again after the last reader leaves the live lookup", async () => {
  const lookup = vi
    .fn<typeof commitViaGh>()
    .mockImplementationOnce(
      (...[, , signal]) =>
        new Promise((...[, reject]) => {
          signal.addEventListener(
            "abort",
            () => {
              reject(signal.reason);
            },
            { once: true },
          );
        }),
    )
    .mockResolvedValueOnce(record);
  const commits = new CommitRecordReads(
    new RevisionMemo(retainedAnswers()),
    lookup,
  );
  const leaving = new AbortController();
  const departed = commits.read(
    source.repository,
    adding,
    false,
    leaving.signal,
  );
  leaving.abort();

  await expect(departed).rejects.toBe(leaving.signal.reason);
  expect(lookup.mock.calls[0]?.[2].aborted).toBe(true);
  await expect(
    commits.read(
      source.repository,
      adding,
      false,
      new AbortController().signal,
    ),
  ).resolves.toEqual(record);
  expect(lookup.mock.calls.map(([, sha]) => sha)).toEqual([adding, adding]);
});

test("a retained commit answer stays eligible only for its own requesting pin", async () => {
  const retained = retainedAnswers();
  const earlier = new CommitRecordReads(new RevisionMemo(retained), () =>
    Promise.resolve(record),
  );
  const signal = new AbortController().signal;
  await earlier.read(source.repository, adding, false, signal);

  const freshRecord = { ...record, login: "changed-account" };
  const { arrived, lookup, release } = heldLookup(freshRecord);
  const current = new CommitRecordReads(new RevisionMemo(retained), lookup);
  const unheard = current.read(source.repository, adding, false, signal);
  await arrived;
  await expect(
    current.read(source.repository, adding, true, signal),
  ).resolves.toEqual(record);
  release();
  await expect(unheard).resolves.toEqual(freshRecord);
  expect(lookup.mock.calls.map(([, sha]) => sha)).toEqual([adding]);
});
