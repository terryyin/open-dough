import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { runGh } from "../../server/ghRead.ts";
import { performListedRecordsRead } from "../../server/listedRecordsRead.ts";
import { parseRequestedRead } from "../../server/requestedRead.ts";
import { listedAt, showAt } from "../../test-support/committedOriginRepo.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";
import { opened } from "../review/verifiedOriginTrunkCase.ts";

vi.mock(import("../../server/ghRead.ts"), async (original) => ({
  ...(await original()),
  runGh: vi.fn(),
}));

const source = makeMe.aPublishedSource.openDough.please();
const syntacticPin = "ab".repeat(20);

test("reads the profile bytes at both verified pins without upstream operations", async () => {
  const settings = '{"nerds":true}';
  const open = await opened(
    makeMe.aRepository
      .withRevision("first", {
        agentProfiles: [
          makeMe.anAgentProfile.preparing({ name: "Akiho" }).please(),
          makeMe.anAgentProfile.preparing({ name: "Kirara" }).please(),
        ],
        files: { ".planning/open-dough.json": settings },
      })
      .withRevision("later", { files: { "later.txt": "Later publication." } })
      .please(),
    source,
  );
  const {
    pinned,
    signal,
    repository: {
      origin,
      revisions: { first, later },
    },
  } = open;
  const profiles = (listedAt(origin, first, ".planning/agents") ?? []).map(
    ({ path }) => ({ path, text: showAt(origin, first, path) }),
  );
  expect(profiles).toHaveLength(2);
  const upstream = vi.mocked(runGh);
  upstream.mockReset();
  const remote = stubRemoteRequestRecording(open.repository.fixture);
  const read = (revision: string) => {
    const request = parseRequestedRead(
      new URLSearchParams({ source: source.id, revision, agents: "profiles" }),
    );
    if (request.kind !== "agent-profiles-at")
      throw new Error(`Expected profiles read, received ${request.kind}`);
    return performListedRecordsRead(pinned, source, request, signal, vi.fn());
  };

  await expect(open.read("first")).resolves.toMatchObject({
    kind: "verified",
    revision: first,
  });
  const beforeFirst = remote.requests();
  await expect(read(first)).resolves.toEqual({
    kind: "answered",
    answer: { revision: first, profiles, settings },
  });
  expect(upstream).not.toHaveBeenCalled();
  expect(remote.requests()).toEqual(beforeFirst);
  await expect(open.read("later")).resolves.toMatchObject({
    kind: "verified",
    revision: later,
  });
  const beforeLater = remote.requests();
  await expect(read(later)).resolves.toEqual({
    kind: "answered",
    answer: { revision: later, profiles, settings },
  });
  expect(upstream).not.toHaveBeenCalled();
  expect(remote.requests()).toEqual(beforeLater);
});

test.each([
  [
    "a repository path",
    { revision: syntacticPin, path: ".planning/agents/yui-chan.json" },
    "An agent profile read names only a pinned revision.",
  ],
  [
    "a revision check",
    { revision: syntacticPin, since: syntacticPin },
    "An agent profile read names only a pinned revision.",
  ],
  [
    "a symbolic pin",
    { revision: "main" },
    "The pinned revision is not a commit sha.",
  ],
] as const)("refuses a profile read with %s", (...[, variant, message]) => {
  const query = new URLSearchParams({
    source: source.id,
    agents: "profiles",
    ...variant,
  });
  expect(parseRequestedRead(query)).toEqual({
    kind: "refused",
    status: 400,
    message,
  });
});
