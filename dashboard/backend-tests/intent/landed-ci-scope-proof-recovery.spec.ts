import { expect, test } from "vitest";
import { performIntentCiHistoryRead } from "../../server/intentCiHistoryRead.ts";
import { keptLandedCiHistory } from "../../server/landedCiHistoryStore.ts";
import {
  source,
  scope,
  anExactAttempt,
} from "./landedCiScopeProofRecoveryCase.ts";

test("the same collector retries a missing artifact for its exact attempt", async () => {
  const { landing, key, list, openCollector } = await anExactAttempt({
    artifacts: [],
  });
  const { revision, receivedAt } = landing;
  const collector = openCollector();

  await collector.pass([landing]);
  expect((await keptLandedCiHistory(source.id)).builds[key]).toMatchObject({
    proof: { kind: "unavailable", reason: "none" },
    proofPending: true,
  });

  await collector.pass([landing]);
  expect(
    await performIntentCiHistoryRead(source, {
      kind: "intent-ci-history",
      scope,
      revision,
      through: receivedAt,
    }),
  ).toMatchObject({
    kind: "answered",
    answer: {
      entries: [
        {
          kind: "point",
          key,
          readings: [
            { kind: "point", unit: "case", ms: 1800 },
            { kind: "point", unit: "file", ms: 130 },
          ],
        },
      ],
    },
  });
  expect(list).toHaveBeenCalledTimes(2);
});
