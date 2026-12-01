import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  parseIntentCiHistoryRead,
  performIntentCiHistoryRead,
} from "../../server/intentCiHistoryRead.ts";
import { historyMeasure } from "../../src/ciHistoryMeasureCapability.ts";
import { landedCiHistorySchema } from "../../src/landedCiHistory.ts";
import {
  changedHistoryObservation,
  projectCiHistoryEvidenceSchema,
  projectCiHistoryGlanceSchema,
} from "../../src/projectCiHistory.ts";
import {
  glanceSource,
  historyAnswer,
  keepGlanceHistory,
} from "../support/retainedGlanceHistory.ts";
import { keepLandedCiHistory } from "../../test-support/support/landedCiHistory.ts";

let home = "";

afterEach(() => {
  if (home !== "") rmSync(home, { recursive: true, force: true });
  home = "";
});

const measured = {
  "gap-reasons": "timing-basis",
  [historyMeasure.name]: historyMeasure.value,
};

function evidenceRead(observation: string) {
  const read = parseIntentCiHistoryRead(
    new URLSearchParams({
      intent: "ci-history",
      ...measured,
      history: "evidence",
      observation,
    }),
  );
  if (read?.kind !== "intent-ci-history")
    throw new Error("Expected admitted evidence read");
  return read;
}

test("a Project Intent glance keeps measured points, typed gaps and prior-build figures and defers the ordered evidence", async () => {
  home = mkdtempSync(path.join(tmpdir(), "ci-project-glance-"));
  await keepGlanceHistory(home);
  const full = landedCiHistorySchema.parse(await historyAnswer(home, measured));
  const wire = await historyAnswer(home, { ...measured, history: "glance" });
  const glance = projectCiHistoryGlanceSchema.parse(wire);

  expect(glance.entries.map(({ kind }) => kind)).toEqual([
    "point",
    "point",
    "point",
    "point",
    "gap",
    "point",
    "point",
    "point",
  ]);
  expect(glance.entries.at(4)).toMatchObject({ reason: "failed" });
  expect(glance.entries.at(6)).toMatchObject({
    kind: "point",
    startedAt: "2026-11-07T09:00:00Z",
    timeMs: 120_000,
    landings: [{ revision: "07".repeat(20), provenance: "exact" }],
  });
  expect(glance.reference).toMatchObject({
    sampleCount: 5,
    averageMs: 100_000,
  });
  expect(JSON.stringify(wire)).not.toMatch(
    /"(runUrl|evidence|medianMs|from|to)"/,
  );

  const evidence = await performIntentCiHistoryRead(
    glanceSource,
    evidenceRead(glance.observation),
    { home },
  );
  expect(evidence.kind).toBe("answered");
  if (evidence.kind !== "answered") throw new Error("Missing evidence");
  const detail = projectCiHistoryEvidenceSchema.parse(evidence.answer);
  expect(detail).toEqual({ ...full, observation: glance.observation });
  expect(detail.entries.at(6)).toMatchObject({
    runAttempt: 1,
    runUrl: "https://ci.invalid/runs/7",
  });
  expect(detail.reference?.medianMs).toBe(100_000);
  expect(detail.reference?.evidence.map(({ status }) => status)).toEqual([
    "included",
    "included",
    "included",
    "included",
    "excluded",
    "included",
    "excluded",
    "selected",
  ]);

  const other = makeMe.aPublishedSource
    .with({
      ...glanceSource,
      repository: "other/repository",
    })
    .please();
  const refusal = {
    kind: "refused",
    status: 409,
    message: changedHistoryObservation,
  };
  await expect(
    performIntentCiHistoryRead(other, evidenceRead(glance.observation), {
      home,
    }),
  ).resolves.toEqual(refusal);
  await keepLandedCiHistory(home, makeMe.aLandedCiHistory.please());
  await expect(
    performIntentCiHistoryRead(glanceSource, evidenceRead(glance.observation), {
      home,
    }),
  ).resolves.toEqual(refusal);
});

test.each([
  "history=evidence",
  "history=evidence&observation=not-an-observation",
  `history=glance&observation=${"a".repeat(64)}`,
  `observation=${"a".repeat(64)}`,
  `history=evidence&observation=${"a".repeat(64)}&entry=`,
  `history=evidence&observation=${"a".repeat(64)}&entry=one&entry=two`,
  "history=glance&entry=one",
  `history=evidence&observation=${"a".repeat(64)}&revision=${"a".repeat(40)}&through=2026-11-05T10:00:00Z`,
  `history=evidence&observation=${"a".repeat(64)}&observation=${"b".repeat(64)}`,
])("scope admission rejects %s", (query) => {
  const params = new URLSearchParams(query);
  params.set("intent", "ci-history");
  params.set("gap-reasons", "timing-basis");
  params.set(historyMeasure.name, historyMeasure.value);
  expect(parseIntentCiHistoryRead(params)).toMatchObject({
    kind: "refused",
    status: 400,
  });
});

test("a reused build keeps its provenance and a pending gap keeps its reason while evidence-only changes expire the observation", async () => {
  home = mkdtempSync(path.join(tmpdir(), "ci-project-evidence-change-"));
  const revisions = ["01".repeat(20), "02".repeat(20), "03".repeat(20)];
  const [built, reused, pending] = revisions;
  if (built === undefined || reused === undefined || pending === undefined)
    throw new Error("Expected three landings");
  const startedAt = "2026-11-01T09:00:00Z";
  const landing = (revision: string, receipt: string, receivedAt: string) =>
    makeMe.aLaunchLanding
      .comparing({ base: "b".repeat(40), revision })
      .deliveredAs({ receipt, delivery: receipt })
      .receivedAt(receivedAt)
      .please();
  const recorded = landing(
    built,
    "30500000-0000-4000-8000-000000000001",
    "2026-11-01T10:00:00Z",
  );
  const equivalent = landing(
    reused,
    "30500000-0000-4000-8000-000000000002",
    "2026-11-02T10:00:00Z",
  );
  const keep = async (runUrl: string) => {
    const build = makeMe.aKeptBuild
      .with({
        revision: built,
        state: "pass",
        runId: 10,
        runAttempt: 1,
        runUrl,
        startedAt,
        completedAt: "2026-11-01T09:03:00Z",
        timeWithoutRunnerWaits: { milliseconds: 60_000 },
      })
      .please();
    await keepLandedCiHistory(
      home,
      makeMe.aLandedCiHistory
        .inTrunkOrder(revisions)
        .recording(recorded, "run/10/1", build)
        .recording(equivalent, "run/10/1", build, "equivalent")
        .pendingLanding({
          receipt: "30500000-0000-4000-8000-000000000003",
          revision: pending,
          receivedAt: "2026-11-03T10:00:00Z",
          waitsFor: "proof",
          runId: 11,
        })
        .please(),
    );
  };
  const glance = async () =>
    projectCiHistoryGlanceSchema.parse(
      await historyAnswer(home, { ...measured, history: "glance" }),
    );
  await keep("https://ci.invalid/runs/10");
  const shown = await glance();
  expect(shown.entries).toMatchObject([
    {
      kind: "point",
      startedAt,
      timeMs: 60_000,
      landings: [
        { revision: built, provenance: "exact" },
        { revision: reused, provenance: "equivalent" },
      ],
    },
    { kind: "gap", reason: "pending", waitsFor: "proof", revision: pending },
  ]);
  await keep("https://ci.invalid/renamed-run/10");
  const fresh = await glance();
  expect(fresh.entries).toEqual(shown.entries);
  expect(fresh.reference).toEqual(shown.reference);
  expect(fresh.observation).not.toBe(shown.observation);
  await expect(
    performIntentCiHistoryRead(glanceSource, evidenceRead(shown.observation), {
      home,
    }),
  ).resolves.toMatchObject({
    kind: "refused",
    status: 409,
  });
});
