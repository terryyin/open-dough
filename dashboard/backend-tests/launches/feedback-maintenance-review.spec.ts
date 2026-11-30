import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { boardConfirmation } from "../../server/boardConfirmation.ts";
import { FeedbackMaintenanceCheck } from "../../server/feedbackMaintenanceCheck.ts";
import { publishedReview } from "../../server/feedbackMaintenanceReview.ts";
import { runGh } from "../../server/ghRead.ts";
import { recordTextAt } from "../../server/localPinnedRecords.ts";
import { performVerifiedTrunkRead } from "../../server/performedRefRead.ts";
import { mountProjectConfiguration } from "../../server/projectConfiguration.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { reviewRepositoryPath } from "../../server/reviewRepositoryStorage.ts";
import { RevisionMemo } from "../../server/revisionMemo.ts";
import { SharedVerifiedOriginTrunk } from "../../server/sharedVerifiedOriginTrunk.ts";
import { feedbackWatchListPath } from "../../src/feedbackReview.ts";
import { publishBranch } from "../../test-support/committedOriginRepo.ts";
import {
  authorizeFeedbackMaintenance,
  dueWatchList,
} from "../../test-support/support/feedbackMaintenanceDue.ts";
import { git, opened } from "../review/verifiedOriginTrunkCase.ts";
import {
  heldUploadPack,
  readUntilClosed,
  releaseWhenFinished,
  signalFifo,
} from "../support/heldUploadPack.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";

vi.mock(import("../../server/ghRead.ts"), async (original) => ({
  ...(await original()),
  runGh: vi.fn(),
}));
vi.mock(import("../../server/localPinnedRecords.ts"), { spy: true });

const reviewed = "2026-11-01";
const reviewAfter = "2026-11-08";
const scheduled = { kind: "scheduled", reviewed, reviewAfter };
const unread = { kind: "unread" };
const dueWatch = dueWatchList(reviewAfter, reviewed);

async function watchList(text?: string | Buffer) {
  const fixture = await opened(
    makeMe.aRepository
      .withRevision("published", {
        files: text === undefined ? {} : { [feedbackWatchListPath]: text },
      })
      .please(),
  );
  const refresh = new ProjectRefresh();
  const { trunks, pinned } = refresh;
  const { source, signal } = fixture;
  const review = reviewRepositoryPath(source);
  return {
    ...fixture,
    refresh,
    review,
    confirmed: () => boardConfirmation(review, source.ref),
    read: () => publishedReview(refresh)(source, signal),
    board: () => performVerifiedTrunkRead(trunks, pinned, source, signal, {}),
  };
}

afterEach(() => {
  expect(runGh).not.toHaveBeenCalled();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

test("fresh checks probe each time and remember the local watch list at the confirmed revision", async () => {
  const { read, repository } = await watchList(dueWatch);
  const remote = stubRemoteRequestRecording(repository.fixture);
  const kept = vi.spyOn(RevisionMemo.prototype, "kept");
  expect(await read()).toEqual(scheduled);
  expect(await read()).toEqual(scheduled);
  expect(remote.requests().map(({ command }) => command)).toEqual([
    "ls-remote",
    "fetch",
    "ls-remote",
  ]);
  expect(recordTextAt).toHaveBeenCalledTimes(2);
  expect(
    kept.mock.calls.filter(([key]) => key.includes(feedbackWatchListPath)),
  ).toHaveLength(1);
});

test("maintenance advances to the newly published watch list within the Board's settled reuse window", async () => {
  const next = "2026-12-08";
  const { repository, source, signal } = await opened(
    makeMe.aRepository
      .withRevision("due", { files: { [feedbackWatchListPath]: dueWatch } })
      .withRevision("advanced", {
        files: { [feedbackWatchListPath]: dueWatchList(next, reviewed) },
      })
      .please(),
  );
  const refresh = new ProjectRefresh();
  const maintenance = publishedReview(refresh);
  publishBranch(repository.origin, source.ref, repository.revisions.due);
  await expect(maintenance(source, signal)).resolves.toEqual(scheduled);

  publishBranch(repository.origin, source.ref, repository.revisions.advanced);
  const { trunks, pinned } = refresh;
  const settled = await trunks.demand(source, pinned, signal);
  expect(settled).toHaveProperty(
    "value.trunk.revision",
    repository.revisions.due,
  );
  await expect(maintenance(source, signal)).resolves.toEqual({
    ...scheduled,
    reviewAfter: next,
  });
});

test.each([
  { name: "missing", text: undefined, kind: "absent" },
  { name: "without a due block", text: "# Watch list\n", kind: "absent" },
  { name: "invalid", text: "```json dough-feedback-review", kind: "invalid" },
  { name: "binary", text: Buffer.from([0, 1, 2]), kind: "unread" },
])("watch list ($name) yields $kind", async ({ text, kind }) => {
  const { read } = await watchList(text);
  await expect(read()).resolves.toMatchObject({ kind });
});

test("a Board open shares the maintenance check's one probe and fetch", async () => {
  const { board, read, repository, review } = await watchList(dueWatch);
  const pack = heldUploadPack(repository.fixture, review, repository.origin);
  const held = readUntilClosed(pack.heldFifo);
  const reading = read();
  releaseWhenFinished(pack.releaseFifo, [reading]);
  await expect(held).resolves.toBe("held\n");
  const opening = board();
  await signalFifo(pack.releaseFifo, true);

  await expect(reading).resolves.toEqual(scheduled);
  expect(await opening).toHaveProperty("answer.revision", repository.trunkSha);
  expect(readFileSync(pack.log, "utf8")).toBe("call\ncall\nheld\n");
});

test("a Board check that was already running cannot answer fresh maintenance demand", async () => {
  const { board, read, repository, review } = await watchList(dueWatch);
  const pack = heldUploadPack(repository.fixture, review, repository.origin);
  const held = readUntilClosed(pack.heldFifo);
  const opening = board();
  releaseWhenFinished(pack.releaseFifo, [opening]);
  await held;
  const reading = read();
  await signalFifo(pack.releaseFifo, true);

  expect(await opening).toHaveProperty("answer.revision", repository.trunkSha);
  await expect(reading).resolves.toEqual(scheduled);
  expect(readFileSync(pack.log, "utf8")).toBe("call\ncall\nheld\ncall\n");
});

test("closing maintenance ends its wait and leaves the Board's check running", async () => {
  const fixture = await watchList(dueWatch);
  const { board, home, refresh, repository, review } = fixture;
  onTestFinished(mountProjectConfiguration("production"));
  authorizeFeedbackMaintenance(home, { host: "claude" });
  const pack = heldUploadPack(repository.fixture, review, repository.origin);
  const held = readUntilClosed(pack.heldFifo);
  const accept = vi.fn();
  const reading = vi.fn(publishedReview(refresh));
  const check = new FeedbackMaintenanceCheck(
    {
      accept,
      attempts: () => Promise.resolve({ attempts: [], readable: true }),
    },
    () => "http://127.0.0.1:4173",
    reading,
  );
  onTestFinished(check.close.bind(check));
  releaseWhenFinished(pack.releaseFifo, []);
  await expect(held).resolves.toBe("held\n");
  const opening = board();
  check.close();
  expect(await reading.mock.results[0]?.value).toEqual(unread);
  await signalFifo(pack.releaseFifo, true);
  expect(await opening).toHaveProperty("answer.revision", repository.trunkSha);
  expect(accept).not.toHaveBeenCalled();
});

test.each([
  { failure: "unreachable", stderr: "" },
  { failure: "credential-refused", stderr: "fatal: could not read Username" },
])(
  "a warm watch list supplies no answer when origin is $failure",
  async ({ stderr }) => {
    const { read, repository, review, confirmed } = await watchList(dueWatch);
    expect(await read()).toEqual(scheduled);
    const prior = await confirmed();
    const gate = path.join(repository.fixture, "refusing-upload-pack");
    const script = `#!/bin/sh\necho '${stderr}' >&2\nexit 128\n`;
    writeFileSync(gate, script, { mode: 0o755 });
    git(review, "config", "remote.origin.uploadpack", gate);

    expect(await read()).toEqual(unread);
    expect(await confirmed()).toEqual(prior);
  },
);

test("a warm watch list supplies no answer when the fresh check times out", async () => {
  const fixture = await watchList(dueWatch);
  const { refresh, repository, review, signal, source, confirmed } = fixture;
  const deadline = new AbortController();
  const trunks = new SharedVerifiedOriginTrunk({
    deadline: () => deadline.signal,
  });
  const pack = heldUploadPack(repository.fixture, review, repository.origin, {
    heldFrom: 2,
  });
  const read = publishedReview({ trunks, pinned: refresh.pinned });
  await expect(read(source, signal)).resolves.toEqual(scheduled);
  const prior = await confirmed();
  const held = readUntilClosed(pack.heldFifo);
  const reading = read(source, signal);
  releaseWhenFinished(pack.releaseFifo, [reading]);
  await expect(held).resolves.toBe("held\n");
  deadline.abort();

  expect(await reading).toEqual(unread);
  expect(await confirmed()).toEqual(prior);
});

test("a warm watch list supplies no answer when the fresh confirmation cannot be recorded", async () => {
  const { read, review, confirmed } = await watchList(dueWatch);
  expect(await read()).toEqual(scheduled);
  const prior = await confirmed();
  mkdirSync(path.join(review, "open-dough-board-confirmation.json.tmp"));

  expect(await read()).toEqual(unread);
  expect(await confirmed()).toEqual(prior);
});

test("a corrupt local watch-list blob is unread at a warmed pin", async () => {
  vi.stubEnv("GIT_CONFIG_COUNT", "1");
  vi.stubEnv("GIT_CONFIG_KEY_0", "fetch.unpackLimit");
  vi.stubEnv("GIT_CONFIG_VALUE_0", "10000");
  const { read, repository, review, confirmed } = await watchList(dueWatch);
  expect(await read()).toEqual(scheduled);
  const fileAtPin = `${repository.trunkSha}:${feedbackWatchListPath}`;
  const oid = git(review, "rev-parse", fileAtPin);
  const object = path.join(review, "objects", oid.slice(0, 2), oid.slice(2));
  chmodSync(object, 0o600);
  writeFileSync(object, "Corrupt loose object");
  expect(await read()).toEqual(unread);
  expect(await confirmed()).toHaveProperty("revision", repository.trunkSha);
});
