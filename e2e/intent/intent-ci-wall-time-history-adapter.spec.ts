// Project Intent's CI time without runner waits history in CI status
// (../../dashboard/src/IntentCiHistory.tsx) for a CI adapter project
// (../../dashboard/test-support/intentCiAdapterProofProject.ts), on a real bare origin
// (../../dashboard/test-support/support/startOrigin.ts) whose dashboard collects its recorded landings
// through the adapter's discovery at a test's pace: an attempt with its start
// and completion is a point measured the same way as a GitHub Actions run;
// a planning-only landing without its own attempt is a No build gap, or
// Pending while it is the newest landing, and borrows no earlier attempt's
// timing; an attempt that stopped without a
// verdict and one with no start or completion are gaps that say why, each
// naming that attempt and linked to it, listed
// by keyboard on a phone (SEED-285#see-landed-ci-wall-time-history example
// 10; SEED-288#reuse-adapter-equivalent-timing). Its pending attempt is in
// ../../dashboard/backend-tests/intent/landed-ci-history-pending-sources.spec.ts.

import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { shortSha } from "../../dashboard/src/baseCiWording.ts";
import { adapterProject } from "../../dashboard/test-support/intentCiAdapterProofProject.ts";
import {
  buildEvidenceRows,
  buildHistoryReading,
  dayWords,
  chooseProjectCiStatus,
  evidenceByKeyboard,
  historyOf,
  expectLinksByKeyboard,
  publishTrunk,
} from "../../dashboard/test-support/intentCiHistoryPage.ts";
import { expectNoSidewaysScrollIn } from "../../dashboard/test-support/pageLayout.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  landedCiHistory,
  recheckingLandedCi,
  storyLandingRecord,
  untilKept,
} from "../../dashboard/test-support/support/landedCiHistory.ts";
import {
  landedTrunk,
  landedTrunkRepository,
} from "../../dashboard/test-support/support/landedCiTrunk.ts";
import { keepLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";

test.use({
  extraEnv: recheckingLandedCi,
  originRepository: landedTrunkRepository([
    { title: "ci", kind: "ci-workflow" },
    { title: "p", kind: "code" },
    { title: "s", kind: "planning" },
    { title: "q", kind: "code" },
    { title: "u", kind: "code" },
    { title: "t", kind: "planning" },
  ]),
});

test("a CI adapter's timed attempt is a point of CI time without runner waits, planning-only landings without their own attempt are No build or Pending gaps, and its cancelled and untimed landings are gaps that say why and name their attempt, by keyboard on a phone", async ({
  page,
  dashboard,
  origin,
}) => {
  // P's attempt passes in 6 min 5 s; S changes planning only and has no
  // attempt; Q's attempt stops without a verdict; U's passes, naming no
  // start or completion; T changes planning only and has no attempt.
  const { landing, landings } = landedTrunk(origin, ["p", "s", "q", "u", "t"]);
  const p = landing("p");
  const s = landing("s");
  const q = landing("q");
  const u = landing("u");
  const t = landing("t");
  const adapter = adapterProject(dashboard.home);
  const attempt = (revision: string, id: string) => ({
    sha: revision,
    runId: `run-${id}`,
    attemptId: `attempt-${id}`,
    branch: "main",
  });
  adapter.answer({
    discover: {
      main: [
        makeMe.aCiAdapterAttempt
          .passed({
            ...attempt(p.revision, "p"),
            startedAt: "2026-11-05T10:00:00Z",
            completedAt: "2026-11-05T10:06:05Z",
          })
          .please(),
        makeMe.aCiAdapterAttempt
          .incomplete({
            ...attempt(q.revision, "q"),
            time: "2026-11-05T10:20:00Z",
          })
          .please(),
        makeMe.aCiAdapterAttempt
          .passedWithoutTimes({
            ...attempt(u.revision, "u"),
            time: "2026-11-05T10:30:00Z",
          })
          .please(),
      ],
    },
    proof: { unavailable: "no summary retained for this attempt" },
    // One job spanning the attempt so CI time without runner waits matches
    // the 6 min 5 s wall interval this journey shows.
    jobsByAttemptId: {
      "attempt-p": {
        jobs: [
          makeMe.aCiTimingJob
            .withTiming({ id: "check", durationMs: 6 * 60_000 + 5_000 })
            .please(),
        ],
      },
    },
  });
  await publishTrunk(page, origin, () => []);
  keepLaunchRecords(dashboard.home, [
    storyLandingRecord(p, "execution"),
    storyLandingRecord(s, "refinement"),
    storyLandingRecord(q, "execution"),
    storyLandingRecord(u, "execution"),
    storyLandingRecord(t, "refinement"),
  ]);
  await page.setViewportSize({ width: 390, height: 844 });
  // Read the initial page while collection works; select Intent's CI status
  // only after the recorded history is ready.
  await Promise.all([untilKept(dashboard.home, landings), openUntilRead(page)]);
  await expect
    .poll(async () => (await landedCiHistory(dashboard)).body)
    .toMatchObject({
      entries: [
        {
          kind: "point",
          revision: p.revision,
          landings: [{ revision: p.revision, provenance: "exact" }],
        },
        { kind: "gap", reason: "no-build", revision: s.revision },
        { kind: "gap", reason: "cancelled", revision: q.revision },
        { kind: "gap", reason: "not-recorded", revision: u.revision },
        // The newest landing waits until CI moves past it.
        { kind: "gap", reason: "pending", revision: t.revision },
      ],
    });

  const panel = await chooseProjectCiStatus(page);
  const builds = await evidenceByKeyboard(page, panel);
  const history = historyOf(panel);
  await expect(buildHistoryReading(history).heading).toHaveText(
    "CI time without runner waits history 1 measured build · Nov 5",
  );
  const sha = shortSha;
  await expect(buildEvidenceRows(builds)).toHaveText([
    `Nov 5 · 6 min 5 s · exact revision ${sha(p.revision)} (SEED-9#p) · Attempt attempt-p`,
    `${dayWords(s.at)} · No build · landed revision ${sha(s.revision)} (SEED-9#s)`,
    `${dayWords(q.at)} · Cancelled · exact revision ${sha(q.revision)} (SEED-9#q) · Attempt attempt-q`,
    `${dayWords(u.at)} · CI wall time not recorded · exact revision ${sha(u.revision)} (SEED-9#u) · Attempt attempt-u`,
    `${dayWords(t.at)} · Pending · no CI run yet · landed revision ${sha(t.revision)} (SEED-9#t)`,
  ]);
  // Each item's attempt link in turn.
  await expectLinksByKeyboard(
    page,
    builds,
    ["p", "q", "u"].map((id) => ({
      name: `Attempt attempt-${id}`,
      href: `https://ci.invalid/builds/run-${id}`,
    })),
  );
  await expectNoSidewaysScrollIn(page, history);
});
