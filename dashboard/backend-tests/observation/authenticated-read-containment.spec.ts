import { chmodSync, renameSync, writeFileSync } from "node:fs";
import { IncomingMessage } from "node:http";
import { Socket } from "node:net";
import path from "node:path";
import { beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { AvatarImages } from "../../server/avatarImages.ts";
import { BranchHeads } from "../../server/branchHeads.ts";
import { execGh, runGh } from "../../server/ghRead.ts";
import { perform } from "../../server/performedRead.ts";
import { parseRequestedRead } from "../../server/requestedRead.ts";
import { reviewRepositoryPath } from "../../server/reviewRepositoryStorage.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { SharedVerifiedOriginTrunk } from "../../server/sharedVerifiedOriginTrunk.ts";
import { git, opened } from "../review/verifiedOriginTrunkCase.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";

vi.mock(import("../../server/ghRead.ts"), async (original) => ({
  ...(await original()),
  execGh: vi.fn(),
  runGh: vi.fn(),
}));

const source = makeMe.aPublishedSource.openDough.please();
const accepted = "a1".repeat(20);
const shown = "b2".repeat(20);
const missing = "cc".repeat(20);
const description = makeMe.aRepository
  .withRevision("base", { backlog: {} })
  .withRevision("accepted", { files: { "publication.md": "Accepted\n" } })
  .withRevision("unrelated", {
    parents: ["base"],
    files: { "unrelated.md": "Unrelated\n" },
    tags: ["unrelated"],
  })
  .withRevision("descendant", {
    parents: ["accepted"],
    files: { "publication.md": "Advanced\n" },
  })
  .please();

function parse(accepted: string, shown: string) {
  const parameters = new URLSearchParams({
    source: source.id,
    revision: shown,
    contains: accepted,
  });
  const read = parseRequestedRead(parameters);
  if (read.kind !== "containment-at")
    throw new Error("Expected an admitted containment read.");
  return read;
}

beforeEach(() => {
  vi.clearAllMocks();
});

type Revision = (typeof description.revisions)[number]["name"];

async function openAt(...published: Revision[]) {
  const open = await opened(description, source);
  const { repository, pinned } = open;
  const { revisions, fixture } = repository;
  for (const name of published) {
    await expect(open.read(name)).resolves.toMatchObject({
      kind: "verified",
      revision: revisions[name],
    });
  }
  const remote = stubRemoteRequestRecording(fixture);
  const boundary = {
    pinned,
    tracked: new Set<AbortController>(),
    branches: new BranchHeads(),
    trunks: new SharedVerifiedOriginTrunk(),
    avatars: new AvatarImages(),
    refresh: new ProjectRefresh(),
  };
  return {
    pinned,
    revisions,
    remote,
    review: reviewRepositoryPath(source),
    containment: (accepted: string, shown: string) =>
      perform(
        new IncomingMessage(new Socket()),
        boundary,
        source,
        parse(accepted, shown),
      ),
  };
}

function expectNoRemote(remote: ReturnType<typeof stubRemoteRequestRecording>) {
  expect(execGh).not.toHaveBeenCalled();
  expect(runGh).not.toHaveBeenCalled();
  expect(remote.requests()).toEqual([]);
}

test.each([
  ["accepted", "accepted", true],
  ["accepted", "descendant", true],
  ["accepted", "base", false],
  ["accepted", "unrelated", false],
  ["missing", "descendant", false],
] as const)(
  "answers for publication %s at verified %s with containment %s",
  async (publication, shown, contained) => {
    const { revisions, review, remote, containment } = await openAt(
      ...(publication === "accepted" && shown !== "accepted"
        ? (["accepted", shown] as const)
        : [shown]),
    );
    const accepted = publication === "missing" ? missing : revisions.accepted;
    if (publication !== "missing")
      expect(git(review, "cat-file", "-t", accepted)).toBe("commit");
    const revision = revisions[shown];
    await expect(containment(accepted, revision)).resolves.toEqual({
      kind: "answered",
      answer: { revision, accepted, contained },
    });
    expectNoRemote(remote);
  },
);

test("keeps answering at an earlier verified revision after origin moves", async () => {
  const {
    revisions: { base, accepted },
    remote,
    containment,
  } = await openAt("accepted", "descendant");
  await expect(containment(base, accepted)).resolves.toMatchObject({
    kind: "answered",
    answer: { revision: accepted, accepted: base, contained: true },
  });
  expectNoRemote(remote);
});

test("refuses a shown revision only heard from a branch", async () => {
  const {
    pinned,
    revisions: { base },
    review,
    remote,
    containment,
  } = await openAt("descendant");
  expect(git(review, "cat-file", "-t", base)).toBe("commit");
  pinned.heardNamed(source, base);
  await expect(containment(base, base)).resolves.toEqual({
    kind: "refused",
    status: 409,
    message: "That shown revision was not verified by this read boundary.",
  });
  expectNoRemote(remote);
});

function localFailure(accepted: string, shown: string) {
  return {
    kind: "failed",
    message: `Local Git could not read whether ${shown} contains ${accepted} from the Review repository.`,
  };
}

test("an unreadable Review repository fails even with an absent accepted commit", async () => {
  const {
    revisions: { descendant },
    review,
    remote,
    containment,
  } = await openAt("descendant");
  renameSync(review, `${review}-unavailable`);
  await expect(containment(missing, descendant)).resolves.toMatchObject(
    localFailure(missing, descendant),
  );
  expectNoRemote(remote);
});

test("a corrupt accepted commit fails instead of answering absent", async () => {
  vi.stubEnv("GIT_CONFIG_COUNT", "1");
  vi.stubEnv("GIT_CONFIG_KEY_0", "fetch.unpackLimit");
  vi.stubEnv("GIT_CONFIG_VALUE_0", "10000");
  const {
    revisions: { accepted, descendant },
    review,
    remote,
    containment,
  } = await openAt("descendant");
  const object = path.join(
    review,
    "objects",
    accepted.slice(0, 2),
    accepted.slice(2),
  );
  chmodSync(object, 0o600);
  writeFileSync(object, "Corrupt loose commit");
  await expect(containment(accepted, descendant)).resolves.toMatchObject(
    localFailure(accepted, descendant),
  );
  expectNoRemote(remote);
});

const shownParameter = `revision=${shown}`;
const acceptedParameter = `contains=${accepted}`;
const pair = `${shownParameter}&${acceptedParameter}`;
const fullRevisions = "A containment read names only full commit shas.";
const onlyRevisions =
  "A containment read names only the revision shown and the accepted revision.";

test.each([
  ["an accepted branch name", `${shownParameter}&contains=main`, fullRevisions],
  [
    "an abbreviated accepted commit",
    `${shownParameter}&contains=${accepted.slice(0, 7)}`,
    fullRevisions,
  ],
  [
    "a symbolic shown revision",
    `revision=HEAD&${acceptedParameter}`,
    fullRevisions,
  ],
  ["a missing shown revision", acceptedParameter, onlyRevisions],
  ["two accepted revisions", `${pair}&contains=${shown}`, onlyRevisions],
  ["an extra file path", `${pair}&path=README.md`, onlyRevisions],
  ["an extra branch", `${pair}&branch=main`, onlyRevisions],
  [
    "a check in place of the shown revision",
    `since=${shown}&${acceptedParameter}`,
    onlyRevisions,
  ],
  [
    "an upper-case accepted revision",
    `${shownParameter}&contains=${accepted.toUpperCase()}`,
    fullRevisions,
  ],
  ["an accepted revision with a suffix", `${pair}%3Bextra`, fullRevisions],
] as const)("refuses %s in a containment request", (...[, query, message]) => {
  expect(
    parseRequestedRead(new URLSearchParams(`source=${source.id}&${query}`)),
  ).toEqual({ kind: "refused", status: 400, message });
});
