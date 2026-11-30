import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { performAdditionRead } from "../../server/additionRead.ts";
import { CommitRecordReads } from "../../server/commitRecordRead.ts";
import type { commitViaGh } from "../../server/ghCommit.ts";
import { PinnedTexts } from "../../server/pinnedTexts.ts";
import { RetainedAnswers } from "../../server/retainedAnswers.ts";
import { RevisionMemo } from "../../server/revisionMemo.ts";
import { opened } from "../review/verifiedOriginTrunkCase.ts";
import { profileAllocationHistory, yui } from "./profileAllocationHistory.ts";
import {
  commitTouching,
  heldCommit,
} from "./revisionReuseComparisonHarness.ts";

const source = makeMe.aPublishedSource.openDough.please();

function retainedAnswers() {
  const directory = mkdtempSync(path.join(tmpdir(), "commit-record-sharing-"));
  onTestFinished(() => {
    rmSync(directory, { recursive: true, force: true });
  });
  return new RetainedAnswers({ directory });
}

test("allocation enrichment and a comparison in flight share the same adding commit lookup", async () => {
  const { repository, read, signal } = await opened(
    profileAllocationHistory,
    source,
  );
  const {
    older: base,
    pinned: revision,
    allocated: adding,
  } = repository.revisions;
  if (base === undefined || revision === undefined || adding === undefined)
    throw new Error("Missing allocation revisions");
  await read("pinned");

  const upstream: string[] = [];
  const provider = heldCommit(
    { ...commitTouching(adding, []), login: "known-allocator" },
    upstream,
  );
  let noteComparison: () => void = () => undefined;
  const comparisonAsked = new Promise<void>((resolve) => {
    noteComparison = resolve;
  });
  const plan = ".planning/slice-plans/900-clock/PLAN.md";
  const planTime = "2026-09-22T08:30:00.000Z";
  const pinned = new PinnedTexts(
    new RevisionMemo(new RetainedAnswers()),
    undefined,
    async (...[, , recordOf]) => {
      const answer = recordOf(adding);
      noteComparison();
      return (await answer).files.map(({ filename }) => filename);
    },
    undefined,
    () => Promise.resolve(planTime),
    provider.read,
  );
  pinned.namedByRef(source, base);
  await pinned.committer(source, base, signal)(plan);
  pinned.answeredBacklog(source, base);
  pinned.namedByRef(source, revision);

  const credit = performAdditionRead(
    pinned,
    source,
    { kind: "addition-at", revision, path: yui },
    signal,
  );
  await provider.arrived;
  const clock = pinned.committer(source, revision, signal)(plan);
  await comparisonAsked;
  provider.release();

  await expect(credit).resolves.toMatchObject({
    answer: { added: { commit: adding, login: "known-allocator" } },
  });
  await expect(clock).resolves.toBe(planTime);
  expect(upstream).toEqual([adding]);
});

const adding = "2c".repeat(20);
const record = { ...commitTouching(adding, []), login: "known-allocator" };

test("one departing waiter leaves the adding-commit lookup running for another", async () => {
  const upstream: string[] = [];
  const provider = heldCommit(record, upstream);
  const lookup = vi.fn<typeof commitViaGh>(provider.read);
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
  provider.release();
  await expect(staying).resolves.toEqual(record);
  expect(upstream).toEqual([adding]);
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

  const upstream: string[] = [];
  const freshRecord = { ...record, login: "changed-account" };
  const provider = heldCommit(freshRecord, upstream);
  const current = new CommitRecordReads(
    new RevisionMemo(retained),
    provider.read,
  );
  const unheard = current.read(source.repository, adding, false, signal);
  await provider.arrived;
  await expect(
    current.read(source.repository, adding, true, signal),
  ).resolves.toEqual(record);
  provider.release();
  await expect(unheard).resolves.toEqual(freshRecord);
  expect(upstream).toEqual([adding]);
});
