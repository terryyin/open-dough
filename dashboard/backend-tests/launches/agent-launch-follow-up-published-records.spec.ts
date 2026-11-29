import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { doneRecordPath } from "../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-done-record.mjs";
import {
  followUpContextInput,
  withFollowUpContext,
} from "../../server/followUpAdmission.ts";
import { execGh, runGh } from "../../server/ghRead.ts";
import { demandVerifiedTrunk } from "../../server/performedRefRead.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { reviewRepositoryPath } from "../../server/reviewRepositoryStorage.ts";
import type { FollowUp } from "../../src/followUpRequest.ts";
import { git, opened } from "../review/verifiedOriginTrunkCase.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";

vi.mock(import("../../server/ghRead.ts"), async (original) => ({
  ...(await original()),
  execGh: vi.fn(),
  runGh: vi.fn(),
}));

const source = makeMe.aPublishedSource.openDough.please();
const identity = "SEED-92#publication";
const shown = makeMe.aDoneRecord
  .completed({ identity, title: "Displayed title" })
  .please();
const later = makeMe.aDoneRecord
  .completed({ identity, title: "Later title" })
  .please();
const doneHistory = makeMe.aRepository
  .withRevision("shown", { doneRecords: [shown], backlog: {} })
  .withRevision("later", { doneRecords: [later] })
  .please();

const taken = makeMe.aBacklogEntry
  .with({
    identity,
    title: "Shown Taken title",
    href: "seeds/92.md#publication",
  })
  .please();
const current = makeMe.aBacklogEntry
  .with({ ...taken, title: "Current Taken title" })
  .please();
const takenHistory = makeMe.aRepository
  .withRevision("shown", { backlog: { taken: [taken] } })
  .withRevision("later", { backlog: { taken: [current] } })
  .please();

function request(followUp: FollowUp) {
  return makeMe.aLaunchRequest
    .adHoc({ source: source.id, instruction: "Continue", followUp })
    .please();
}

beforeEach(() => {
  vi.clearAllMocks();
});

async function setup<Name extends string>(
  history: Parameters<typeof opened<Name>>[0],
  displayed: Name,
) {
  const { repository, signal } = await opened(history, source);
  const refresh = new ProjectRefresh();
  const advance = (name: Name) =>
    git(
      repository.origin,
      "update-ref",
      `refs/heads/${source.ref}`,
      repository.revisions[name],
    );
  advance(displayed);
  const revision = repository.revisions[displayed];
  await expect(
    demandVerifiedTrunk(refresh.trunks, refresh.pinned, source, signal, {}),
  ).resolves.toMatchObject({ trunk: { kind: "verified", revision } });
  const remote = stubRemoteRequestRecording(repository.fixture);
  const input = followUpContextInput(refresh);
  return { revision, advance, remote, input };
}

function expectNoProviderCalls() {
  expect(runGh).not.toHaveBeenCalled();
  expect(execGh).not.toHaveBeenCalled();
}

test("a Done follow-up carries the displayed record after origin moves without a new remote read", async () => {
  const { revision, advance, remote, input } = await setup(
    doneHistory,
    "shown",
  );
  advance("later");
  const followUp = makeMe.aFollowUp.ofStory(shown, revision).please();

  await expect(
    withFollowUpContext(request(followUp), source, input),
  ).resolves.toMatchObject({
    followUp: {
      storyIdentity: identity,
      context: {
        message: expect.stringContaining(
          `${identity} — ${shown.title}`,
        ) as unknown,
      },
    },
  });
  expectNoProviderCalls();
  expect(remote.requests()).toEqual([]);
});

test("a missing Done record refuses with the existing message", async () => {
  const { revision, remote, input } = await setup(doneHistory, "shown");
  const followUp = makeMe.aFollowUp
    .ofStory("SEED-99#missing", revision)
    .please();

  await expect(
    withFollowUpContext(request(followUp), source, input),
  ).rejects.toMatchObject({
    status: 404,
    message:
      "The done story this follows up is not published at the revision shown.",
  });
  expectNoProviderCalls();
  expect(remote.requests()).toEqual([]);
});

test("an unreadable Done blob refuses with the existing read-failure message", async () => {
  vi.stubEnv("GIT_CONFIG_COUNT", "1");
  vi.stubEnv("GIT_CONFIG_KEY_0", "fetch.unpackLimit");
  vi.stubEnv("GIT_CONFIG_VALUE_0", "10000");
  const { revision, remote, input } = await setup(doneHistory, "shown");
  const review = reviewRepositoryPath(source);
  const oid = git(
    review,
    "rev-parse",
    `${revision}:.planning/${doneRecordPath(identity)}`,
  );
  const blob = path.join(review, "objects", oid.slice(0, 2), oid.slice(2));
  chmodSync(blob, 0o600);
  writeFileSync(blob, "Corrupt loose object");

  const followUp = makeMe.aFollowUp.ofStory(shown, revision).please();
  await expect(
    withFollowUpContext(request(followUp), source, input),
  ).rejects.toMatchObject({
    status: 502,
    message:
      "The done story this follows up could not be read at the revision shown.",
  });
  expectNoProviderCalls();
  expect(remote.requests()).toEqual([]);
});

test("a Taken follow-up takes its title from a fresh verified backlog", async () => {
  const { revision, advance, remote, input } = await setup(
    takenHistory,
    "shown",
  );
  advance("later");
  const followUp = makeMe.aFollowUp.ofTakenStory(taken, revision).please();

  await expect(
    withFollowUpContext(request(followUp), source, input),
  ).resolves.toMatchObject({
    followUp: {
      storyIdentity: identity,
      context: {
        message: expect.stringContaining(
          `${identity} — ${current.title}`,
        ) as unknown,
      },
    },
  });
  expectNoProviderCalls();
  expect(
    remote.requests().filter(({ command }) => command === "ls-remote"),
  ).toHaveLength(1);
});

test("a Taken follow-up refuses when its fresh confirmation cannot be recorded", async () => {
  const { revision, advance, input } = await setup(takenHistory, "shown");
  advance("later");
  mkdirSync(
    path.join(
      reviewRepositoryPath(source),
      "open-dough-board-confirmation.json.tmp",
      "held",
    ),
    {
      recursive: true,
    },
  );

  const followUp = makeMe.aFollowUp.ofTakenStory(taken, revision).please();
  await expect(
    withFollowUpContext(request(followUp), source, input),
  ).rejects.toMatchObject({
    status: 502,
    message:
      "The published membership of the story this follows up could not be read.",
  });
  expectNoProviderCalls();
});

test("a retained session can follow up a Done story whose record is in the fresh verified revision", async () => {
  const { advance, input } = await setup(doneHistory, "shown");
  advance("later");
  const kept = makeMe.aLaunchRecord
    .executing({ identity, title: "Previous execution", source: source.id })
    .inClaudeSession({ sessionId: "previous" })
    .markedDone()
    .please();
  const followUp = makeMe.aFollowUp.ofSession(kept).please();

  await expect(
    withFollowUpContext(request(followUp), source, {
      ...input,
      keptSession: () => Promise.resolve(kept),
    }),
  ).resolves.toMatchObject({
    followUp: {
      storyIdentity: identity,
      context: expect.stringContaining("Previous execution") as unknown,
    },
  });
  expectNoProviderCalls();
});
