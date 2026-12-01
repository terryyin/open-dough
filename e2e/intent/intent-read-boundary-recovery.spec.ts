// Intent reads the Board's local Git revision, including while GitHub is
// holding back other reads. Repaired Git objects can be read at the same pin.

import {
  expect,
  githubFor,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  doughnut,
  doughnutSettings,
  publishIntentProject,
} from "../../dashboard/test-support/intentCodeBrowseFixtures.ts";
import {
  countLocationsReads,
  intentLocationName,
} from "../../dashboard/test-support/intentPerspectivePage.ts";
import {
  advanceRecoveryClock,
  locationFiles,
  openDoughnut,
  opened,
  readFailure,
  readRetry,
  settingsPath,
} from "../../dashboard/test-support/intentReadRecoveryPage.ts";
import { rateLimitedAnswer } from "../../dashboard/test-support/publishedOrigin.ts";
import { whileNotingChecks } from "../../dashboard/test-support/pageRequestNotes.ts";
import { readAt } from "../../dashboard/test-support/support/sharedReads.ts";
import { authenticatedReadEndpoint } from "../../dashboard/src/authenticatedReadRules.ts";
import {
  admittedRateLimitProfile,
  requestRateLimitedProfile,
} from "../observation/rateLimitAllocation.ts";
import {
  damageReviewObject,
  looseReviewObjects,
} from "./intentReviewObject.ts";

test.use({ extraEnv: looseReviewObjects });

function locationsAt(revision: string) {
  return (response: { url(): string }) => {
    const { pathname, searchParams } = new URL(response.url());
    return (
      pathname === authenticatedReadEndpoint &&
      searchParams.get("intent") === "locations" &&
      searchParams.get("revision") === revision
    );
  };
}

const location = { path: "scripts", files: ["scripts/example.test.mjs"] };

for (const failure of ["settings", "listing"] as const) {
  test(`Intent recovers from an unreadable local ${failure} object at the same revision`, async ({
    afterGitHubStops,
    page,
    dashboard,
  }) => {
    await pausePageClockAt(page, opened);
    const { revision } = await publishIntentProject(
      page,
      doughnut,
      doughnutSettings,
      locationFiles,
      afterGitHubStops,
    );
    const board = await openDoughnut(page, revision);
    const reads = countLocationsReads(page);
    const github = githubFor(page);
    const before = github.calls.length;
    const settings = failure === "settings";
    const listingError = `Local Git could not read scripts at ${revision} from the Review repository.`;
    const damaged = damageReviewObject(
      dashboard.home,
      doughnut.repository,
      revision,
      settings ? settingsPath : location.path,
    );
    try {
      const failing = page.waitForResponse(locationsAt(revision));
      const intent = await board.openIntent();
      await expect(readFailure(intent)).toContainText(
        settings ? `${settingsPath} could not be read` : listingError,
      );
      await expect(readRetry(readFailure(intent))).toBeVisible();
      const failureResponse = await failing;
      expect(failureResponse.status()).toBe(settings ? 200 : 502);
      expect(await failureResponse.json()).toEqual(
        settings
          ? {
              revision,
              locations: null,
              settingsProblem: "unreadable",
              recovery: "transient",
            }
          : { error: listingError, recovery: "transient" },
      );

      damaged.restore();
      const recovering = page.waitForResponse(locationsAt(revision));
      await whileNotingChecks(page, async (askedAfter) => {
        await advanceRecoveryClock(page, 14_999);
        expect(reads()).toBe(1);
        expect(await askedAfter()).toEqual([]);
        await advanceRecoveryClock(page, 251);
        expect(reads()).toBe(2);
        expect(await askedAfter()).toHaveLength(1);
      });
      const recovered = await recovering;
      expect(recovered.status()).toBe(200);
      expect(await recovered.json()).toMatchObject({
        revision,
        locations: [location],
      });
      await expect(intentLocationName(intent, location.path)).toBeVisible();
      await expect(readFailure(intent)).toHaveCount(0);
      expect(
        github.calls
          .slice(before)
          .filter(
            ({ request }) =>
              request.kind === "content" || request.kind === "tree",
          ),
      ).toEqual([]);
    } finally {
      damaged.restore();
    }
  });
}

test("Intent shows local locations after a Git-backed Board check during a GitHub wait", async ({
  afterGitHubStops,
  page,
  dashboard,
}) => {
  await pausePageClockAt(page, opened);
  const { revision } = await publishIntentProject(
    page,
    doughnut,
    doughnutSettings,
    locationFiles,
    afterGitHubStops,
  );
  const board = await openDoughnut(page, revision);
  const allocation = await admittedRateLimitProfile(dashboard);
  const limited = await requestRateLimitedProfile(
    dashboard,
    allocation,
    rateLimitedAnswer(429, { "Retry-After": "900" }),
  );
  expect(limited.status).toBe(502);
  expect(JSON.parse(limited.body)).toMatchObject({ retryAfterSeconds: 900 });

  const github = githubFor(page);
  const before = github.calls.length;
  const check = await readAt(dashboard, {
    source: "doughnut",
    query: `&since=${revision}&fresh=1`,
  });
  expect(check.status).toBe(200);
  expect(JSON.parse(check.body)).toMatchObject({ revision, changed: false });
  expect(github.calls.slice(before)).toEqual([]);
  const locations = page.waitForResponse(locationsAt(revision));
  const intent = await board.openIntent();
  const response = await locations;
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({
    revision,
    locations: [location],
  });
  await expect(intentLocationName(intent, location.path)).toBeVisible();
  await expect(readFailure(intent)).toHaveCount(0);
  expect(
    github.calls
      .slice(before)
      .filter(
        ({ request }) => request.kind === "content" || request.kind === "tree",
      ),
  ).toEqual([]);
});
