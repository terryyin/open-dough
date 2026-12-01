// A new launch judges its base at the head a fresh shared check of published
// Git verified (`../../server/baseCiStartGate.ts`), along its first parents:
// a warm pass cannot start work while origin is unreachable, the
// confirmation recheck judges fresh Git again, and a pass only on a merged
// side parent cannot pass the base. A command ciAdapter answers CI.

import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  baseCiStartAnswer,
  judgeLaunchBase,
} from "../../server/baseCiStartGate.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { opened } from "./verifiedOriginTrunkCase.ts";

// The fixture checkout's settings name a command adapter whose discover
// answers the attempts the case last stated.
function answeringAdapter(checkout: string) {
  const answers = path.join(checkout, "adapter-attempts.json");
  const adapter = path.join(checkout, "adapter.mjs");
  writeFileSync(
    adapter,
    `import { readFileSync } from "node:fs";
for await (const chunk of process.stdin) void chunk;
process.stdout.write(JSON.stringify({ attempts: JSON.parse(readFileSync(${JSON.stringify(answers)}, "utf8")) }));
`,
  );
  const settings = makeMe.projectCiSettings
    .with({ ciAdapter: [process.execPath, adapter] })
    .please();
  mkdirSync(path.join(checkout, ".planning"), { recursive: true });
  writeFileSync(
    path.join(checkout, ".planning", "open-dough.json"),
    `${JSON.stringify(settings)}\n`,
  );
  return (attempts: readonly unknown[]) => {
    writeFileSync(answers, JSON.stringify(attempts));
  };
}

const at = (sha: string) => ({
  sha,
  runId: `run-${sha.slice(0, 7)}`,
  attemptId: "1",
  time: "2026-10-01T00:00:00Z",
  branch: "main",
});

function sharedRefresh() {
  const refresh = new ProjectRefresh({ reuseMs: () => 60_000 });
  onTestFinished(() => refresh.close());
  return refresh;
}

test("a warm pass with origin unreachable asks unread, and the confirmed recheck judges fresh Git", async () => {
  const { repository, source } = await opened(
    makeMe.aRepository.withRevision("trunk").please(),
  );
  const trunk = repository.revisions.trunk;
  const folder = { path: repository.fixture, shown: "fixture" };
  const answer = answeringAdapter(repository.fixture);
  const refresh = sharedRefresh();
  const launch = () =>
    makeMe.aLaunchRequest.executing({
      identity: "SEED-1#story-a",
      title: "Story A",
    });
  const startAnswer = (asked = launch().please()) =>
    baseCiStartAnswer(
      source,
      asked,
      folder,
      () => Promise.resolve(undefined),
      refresh,
    );

  answer([makeMe.aCiAdapterAttempt.passedWithoutTimes(at(trunk)).please()]);
  await expect(startAnswer()).resolves.toBeUndefined();

  const away = `${repository.origin}-away`;
  renameSync(repository.origin, away);
  await expect(startAnswer()).resolves.toMatchObject({
    kind: "base-ci",
    state: "unread",
    reason: "The published head of main could not be verified",
  });

  renameSync(away, repository.origin);
  answer([makeMe.aCiAdapterAttempt.failed(at(trunk)).please()]);
  await expect(
    startAnswer(
      launch()
        .confirmingBaseCi({ revision: "unavailable", state: "unread" })
        .please(),
    ),
  ).resolves.toMatchObject({
    kind: "base-ci",
    state: "failed",
    revision: trunk,
  });
});

test("a pass only on a merged side parent cannot pass the base", async () => {
  const { repository, source } = await opened(
    makeMe.aRepository
      .withRevision("base")
      .withRevision("side", { parents: ["base"] })
      .withRevision("merge", { parents: ["base", "side"] })
      .please(),
  );
  const answer = answeringAdapter(repository.fixture);
  answer([
    makeMe.aCiAdapterAttempt
      .passedWithoutTimes(at(repository.revisions.side))
      .please(),
  ]);

  await expect(
    judgeLaunchBase(
      source,
      { path: repository.fixture, shown: "fixture" },
      sharedRefresh(),
    ),
  ).resolves.toMatchObject({
    state: "unread",
    reason: expect.stringContaining(
      "No result of the selected check was found in the readable history",
    ) as unknown,
  });
});
