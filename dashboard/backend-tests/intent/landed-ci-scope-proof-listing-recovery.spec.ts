import { expect, test } from "vitest";
import { performIntentCiHistoryRead } from "../../server/intentCiHistoryRead.ts";
import { keptLandedCiHistory } from "../../server/landedCiHistoryStore.ts";
import {
  source,
  scope,
  folder,
  measuredFile,
  zeroFile,
  anExactAttempt,
} from "./landedCiScopeProofRecoveryCase.ts";

test("an unanswered artifact listing recovers the exact attempt after collector restart", async () => {
  const { landing, key, gh, list, archive, openCollector } =
    await anExactAttempt({ artifacts: "unavailable" });
  const { revision, receivedAt } = landing;
  const original = openCollector();
  await original.pass([landing]);

  const gapRead = await performIntentCiHistoryRead(source, {
    kind: "intent-ci-history",
    scope,
    revision,
    through: receivedAt,
  });
  expect(gapRead).toMatchObject({
    kind: "answered",
    answer: {
      entries: [
        {
          kind: "gap",
          key,
          reason: "Unreadable CI proof summary",
          build: { revision, runId: 91, runAttempt: 2 },
        },
      ],
    },
  });
  const initial = await keptLandedCiHistory(source.id);
  expect(initial.builds[key]).toMatchObject({
    proof: { kind: "unavailable", reason: "unreadable" },
    proofPending: true,
  });

  // A new pass and proof reader resume from the same store with no live receipt.
  original.close();
  const reopened = openCollector();
  await reopened.pass([]);

  const recovered = await keptLandedCiHistory(source.id);
  expect(Object.keys(recovered.builds)).toEqual([key]);
  expect(recovered.landings[landing.receipt]?.observed).toEqual({
    kind: "build",
    build: key,
    selection: "exact",
  });
  expect(recovered.builds[key]).toMatchObject({ proof: { kind: "summary" } });
  const discoveryCount = gh.mock.calls.length;
  for (const [path, caseMs, fileMs] of [
    [scope, 1800, 130],
    [folder, 1200, 80],
    [measuredFile, 1200, 80],
    [zeroFile, 0, 0],
  ] as const) {
    expect(
      await performIntentCiHistoryRead(source, {
        kind: "intent-ci-history",
        scope: path,
        revision,
        through: receivedAt,
      }),
    ).toMatchObject({
      kind: "answered",
      answer: {
        path,
        entries: [
          {
            kind: "point",
            key,
            selected: true,
            readings: [
              { kind: "point", unit: "case", ms: caseMs },
              { kind: "point", unit: "file", ms: fileMs },
            ],
          },
        ],
      },
    });
  }
  expect(gh).toHaveBeenCalledTimes(discoveryCount);
  expect(list).toHaveBeenCalledTimes(2);
  expect(list.mock.calls.map(([args]) => args[1])).toEqual([
    expect.stringContaining("/91/artifacts?name=ci-proof-summary-attempt-2"),
    expect.stringContaining("/91/artifacts?name=ci-proof-summary-attempt-2"),
  ]);
  expect(archive).toHaveBeenCalledTimes(1);
});
