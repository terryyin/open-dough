import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { integrationDeveloper } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { runGh } from "../../server/ghRead.ts";
import { performPinnedFileRead } from "../../server/performedPinnedFileRead.ts";
import { parseRequestedRead } from "../../server/requestedRead.ts";
import { intentSettingsText } from "../../test-support/support/intentSettingsFile.ts";
import { opened } from "../review/verifiedOriginTrunkCase.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";

vi.mock(import("../../server/ghRead.ts"), async (original) => ({
  ...(await original()),
  runGh: vi.fn(),
}));

const intentPath = "checks/release notes.check";
const boardPath = "docs/release-notes.md";
const originalTime = "2026-09-23T08:30:00.000Z";
const retainedTime = "2026-09-24T18:15:00.000Z";
const story = makeMe.aBacklogEntry
  .with({
    title: "Read the release notes",
    identity: "SEED-history#release-notes",
    href: `/${boardPath}`,
  })
  .please();
const description = makeMe.aRepository
  .withRevision("original", {
    backlog: { taken: [story] },
    files: {
      ".planning/open-dough.json": intentSettingsText(
        makeMe.intentSettings
          .withLocations(
            makeMe.anIntentLocation
              .at("checks")
              .withSources({ include: ["**/*.check"] })
              .please(),
          )
          .please(),
      ),
      [intentPath]: "check release\n",
      [boardPath]: "# Earlier release notes\n",
    },
    committer: { ...integrationDeveloper, date: originalTime },
  })
  .withRevision("later", {
    files: { [boardPath]: "# Retained release notes\n" },
    committer: { ...integrationDeveloper, date: retainedTime },
  })
  .please();

async function pathHistory() {
  const { pinned, source, repository, signal, read } =
    await opened(description);
  const at = (revision: string, path: string) => {
    const request = parseRequestedRead(
      new URLSearchParams({ revision, path, committed: "last" }),
    );
    if (request.kind !== "commit-time-at")
      throw new Error(`Unexpected read: ${request.kind}`);
    return performPinnedFileRead(pinned, source, request, signal);
  };
  vi.mocked(runGh).mockClear();
  return {
    ...repository.revisions,
    at,
    verify: read,
    machine: repository.fixture,
  };
}

test("a cold Intent history read admits the published pin and a warm repeat uses local Git only", async () => {
  const { later, at, machine } = await pathHistory();
  const remote = stubRemoteRequestRecording(machine);
  const start = performance.now();
  const cold = await at(later, intentPath);
  const coldMs = performance.now() - start;
  expect(cold).toEqual({
    kind: "answered",
    answer: { revision: later, path: intentPath, committedAt: originalTime },
  });
  expect(remote.requests().map(({ command }) => command)).toEqual(["fetch"]);
  const warmStart = performance.now();
  await expect(at(later, intentPath)).resolves.toEqual(cold);
  const warmMs = performance.now() - warmStart;
  expect(remote.requests()).toHaveLength(1);
  expect(runGh).not.toHaveBeenCalled();
  console.info(
    `Intent path history: cold ${coldMs.toFixed(2)} ms, 0 GitHub calls, 1 remote Git operation. Warm ${warmMs.toFixed(2)} ms, 0 GitHub calls, 0 remote Git operations.`,
  );
});

test("refuses an Intent history pin the published target does not contain", async () => {
  const { at, later, verify, machine } = await pathHistory();
  await verify("later");
  await verify("original");
  const remote = stubRemoteRequestRecording(machine);
  await expect(at(later, intentPath)).resolves.toMatchObject({
    kind: "refused",
    status: 409,
    message: "That revision is not published on this project's target.",
  });
  expect(remote.requests().map(({ command }) => command)).toEqual(["fetch"]);
  expect(runGh).not.toHaveBeenCalled();
});

test("a confirmed Board view can read its Intent path history without a target sync", async () => {
  const { later, at, verify, machine } = await pathHistory();
  await expect(verify("later")).resolves.toMatchObject({ revision: later });
  const remote = stubRemoteRequestRecording(machine);
  await expect(at(later, intentPath)).resolves.toEqual({
    kind: "answered",
    answer: { revision: later, path: intentPath, committedAt: originalTime },
  });
  expect(remote.requests()).toEqual([]);
  expect(runGh).not.toHaveBeenCalled();
});

test("a Board history pin remains readable after trunk rewinds past it", async () => {
  const { at, later, original, verify, machine } = await pathHistory();
  await expect(verify("later")).resolves.toMatchObject({ revision: later });
  await expect(verify("original")).resolves.toMatchObject({
    revision: original,
  });
  const remote = stubRemoteRequestRecording(machine);
  const start = performance.now();
  const first = await at(later, boardPath);
  const firstMs = performance.now() - start;
  expect(first).toEqual({
    kind: "answered",
    answer: { revision: later, path: boardPath, committedAt: retainedTime },
  });
  const warmStart = performance.now();
  await expect(at(later, boardPath)).resolves.toEqual(first);
  const warmMs = performance.now() - warmStart;
  expect(remote.requests()).toEqual([]);
  expect(runGh).not.toHaveBeenCalled();
  console.info(
    `Verified Board path history: first ${firstMs.toFixed(2)} ms, warm ${warmMs.toFixed(2)} ms, 0 GitHub and 0 remote Git calls at both boundaries.`,
  );
});
