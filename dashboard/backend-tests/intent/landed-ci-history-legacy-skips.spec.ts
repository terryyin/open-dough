// Landings kept before history recorded the CI provider's skipped run
// (../../server/landedCiProviderSkip.ts) are observed again on the next
// collection pass: a provider-reported skip joins its timed proofless
// equivalent and keeps the skipped run; a skip's gap stays as observed with
// that run; an equivalent point whose landing has no run at all becomes the
// no-build gap, while its measured build stays the exact point of its own
// landing. Reading the history without collection leaves the saved document
// untouched.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { keptLandedCiHistory } from "../../server/landedCiHistoryStore.ts";
import {
  historyEntries,
  keepHistory,
  landedCiPassInputs,
  machineHome,
  passProject,
} from "../support/landedCiPassInputs.ts";

const [equivalent, skip, expiredEquivalent, expiredSkip, missing] = [
  "1".repeat(40),
  "2".repeat(40),
  "3".repeat(40),
  "4".repeat(40),
  "5".repeat(40),
] as const;
const trunk = [equivalent, skip, expiredEquivalent, expiredSkip, missing];
const equivalentAt = "2026-11-05T09:55:00.000Z";
const skipAt = "2026-11-05T09:56:00.000Z";
const expiredAt = "2026-11-05T09:58:00.000Z";
const missingAt = "2026-11-05T09:59:00.000Z";

// The story each landing names and the receipt it landed under, shared by
// its launch record and the observation the history retained for it.
const story = (revision: string) => ({
  identity: `SEED-9#${revision.slice(0, 1)}`,
  receipt: `receipt-${revision.slice(0, 1)}`,
});

const retained = (
  revision: string,
  receivedAt: string,
  reason: "no-proof" | "expired",
  build: { revision: string; runId: number },
) => ({
  ...story(revision),
  revision,
  receivedAt,
  reason,
  build: { ...build, provenance: "equivalent" as const },
});

const run = (headSha: string, databaseId: number) =>
  makeMe.aRevisionCiRun
    .with({
      headSha,
      databaseId,
      startedAt: "2026-11-05T09:00:00Z",
      completedAt: "2026-11-05T09:05:00Z",
    })
    .please();

const landed = (revision: string, at: string) => {
  const { identity, receipt } = story(revision);
  return makeMe.aLaunchRecord
    .executing({ identity, title: "t" })
    .launchedAt(at)
    .landedAt(revision, { receipt })
    .please();
};

// Kept history from before the provider's skipped run was recorded: a
// no-proof gap and an expired gap at planning-only skips naming their
// equivalent builds, and an equivalent point for a landing CI never ran;
// the pass lists runs 81 and 82, whose proofs are absent and expired.
async function legacySkips() {
  const home = machineHome();
  const file = await keepHistory(
    home,
    makeMe.aLandedCiHistory
      .inTrunkOrder(trunk)
      .unmeasuredLanding(
        retained(skip, skipAt, "no-proof", { revision: equivalent, runId: 81 }),
      )
      .unmeasuredLanding(
        retained(expiredSkip, expiredAt, "expired", {
          revision: expiredEquivalent,
          runId: 82,
        }),
      )
      .recording(
        {
          ...makeMe.aLaunchLanding
            .deliveredAs({
              delivery: story(missing).receipt,
              receipt: story(missing).receipt,
            })
            .comparing({ base: expiredSkip, revision: missing })
            .receivedAt(missingAt)
            .please(),
          identity: story(missing).identity,
        },
        "run/81/1",
        {
          revision: equivalent,
          state: "pass",
          runId: 81,
          runAttempt: 1,
          startedAt: "2026-11-05T09:00:00Z",
          completedAt: "2026-11-05T09:05:00Z",
        },
        "equivalent",
      )
      .please(),
  );
  const pass = landedCiPassInputs(
    trunk,
    {
      runs: () => [run(equivalent, 81), run(expiredEquivalent, 82)],
      records: () => [
        landed(equivalent, equivalentAt),
        landed(skip, skipAt),
        landed(expiredSkip, expiredAt),
        landed(missing, missingAt),
      ],
      skips: [skip, expiredSkip],
      proofOf: (proven) =>
        makeMe.aCiProof
          .unavailable(proven.runId === 82 ? "expired" : "none")
          .please(),
    },
    home,
  );
  const observedAt = async (revision: string) =>
    (await keptLandedCiHistory(passProject.id, home)).landings[
      story(revision).receipt
    ]?.observed;
  // The landings the history read measures by the point at `revision`.
  const landingsAtPoint = async (revision: string) =>
    (await historyEntries(home)).flatMap((entry) =>
      entry.kind === "point" && entry.revision === revision
        ? entry.landings
        : [],
    );
  return { home, file, pass, observedAt, landingsAtPoint };
}

test("reading the history without collection leaves legacy skips as saved", async () => {
  const { home, file } = await legacySkips();
  const saved = readFileSync(file, "utf8");

  expect(await historyEntries(home)).toContainEqual(
    expect.objectContaining({
      kind: "point",
      revision: equivalent,
      landings: [expect.objectContaining({ revision: missing })],
    }),
  );
  expect(readFileSync(file, "utf8")).toBe(saved);
});

test("a legacy no-proof skip joins its timed equivalent build and keeps the provider's skipped run", async () => {
  const { pass, observedAt, landingsAtPoint } = await legacySkips();

  await pass.collect();
  expect(await landingsAtPoint(equivalent)).toContainEqual(
    expect.objectContaining({ revision: skip, provenance: "equivalent" }),
  );
  expect(await observedAt(skip)).toMatchObject({
    selection: "equivalent",
    skippedRun: { runId: pass.skippedRunAt(skip).databaseId },
  });
});

test("a legacy equivalent point whose landing lists no run becomes a no-build gap; its build stays the exact point of its own landing", async () => {
  const { home, pass, landingsAtPoint } = await legacySkips();

  await pass.collect();
  expect(await historyEntries(home)).toContainEqual(
    expect.objectContaining({
      kind: "gap",
      reason: "no-build",
      revision: missing,
    }),
  );
  expect(await landingsAtPoint(equivalent)).toContainEqual(
    expect.objectContaining({ revision: equivalent, provenance: "exact" }),
  );
});

test("a legacy expired skip stays expired with the provider's skipped run", async () => {
  const { pass, observedAt } = await legacySkips();

  await pass.collect();
  expect(await observedAt(expiredSkip)).toMatchObject({
    kind: "gap",
    reason: "expired",
    skippedRun: { runId: pass.skippedRunAt(expiredSkip).databaseId },
  });
});

test("legacy skips observed again stay final on the next collection pass", async () => {
  const { file, pass } = await legacySkips();
  await pass.collect();
  const settled = readFileSync(file, "utf8");

  await pass.collect();
  expect(readFileSync(file, "utf8")).toBe(settled);
});
