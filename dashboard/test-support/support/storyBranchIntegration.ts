// A claimed Story Branch Mode launch over the real installed start and bare
// origin (./startOrigin.ts), and its trunk integration through the installed
// `history-preserving-publication.mjs integrate`.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { performCheckoutWork } from "../../../Distribution/tests/support/repository-checkout-work.mjs";
import type { CheckoutWork } from "../../../Distribution/tests/support/repositoryCheckoutWorkTestData.mjs";
import { launch, recordsOf } from "../agentLaunchBoundary.ts";
import { installedSkillPath } from "../../server/launchHosts.ts";
import type { LaunchRecord } from "../../src/launchRecord.ts";
import type { StoryLaunchRequest } from "../../src/launchRequest.ts";
import { quote, reportingChild } from "./completionRecovery.ts";
import type { DashboardServer } from "./dashboardServer.ts";
import { git } from "./launchLanding.ts";
import { requestFor } from "./launchDashboard.ts";
import { expect } from "./pageTest.ts";
import type { StartOrigin } from "./startOrigin.ts";
import { checkedIntegrationCommand } from "./retainedStoryLanding.ts";

export async function claimedRecord(
  server: DashboardServer,
): Promise<LaunchRecord> {
  const record = (
    (await recordsOf(server, "open-dough")) as LaunchRecord[]
  ).find(({ start }) => start !== undefined && !("tracking" in start));
  if (record === undefined) throw new Error("Missing launch record.");
  return record;
}

type Host = "claude" | "codex";
type Choices = Pick<StoryLaunchRequest, "model" | "effort">;

// Launches the queued story's execution in Story Branch Mode and answers its
// kept record, claimed start and reporting with the landing context.
export async function claimedStoryBranchLaunch(
  server: DashboardServer,
  host: Host = "claude",
  choices: Choices = {},
) {
  if (host === "claude") server.claudeScenario("launched");
  const response = await launch(server, {
    ...requestFor("execution", {
      tracking: "standard",
      workspace: "isolated",
      landing: "review",
    }),
    ...choices,
    host,
  });
  expect(
    (JSON.parse(response.body) as { kind: string }).kind,
    response.body,
  ).toBe("launched");
  const record = await claimedRecord(server);
  const start = record.start;
  const reporting = record.request.reporting;
  const landingContext = reporting?.landingContext;
  if (
    start === undefined ||
    "tracking" in start ||
    reporting === undefined ||
    landingContext === undefined
  )
    throw new Error("Missing claimed start with a landing context.");
  return { record, start, reporting, landingContext, host };
}

// The declared story work is pushed before any local suffix. A trunk advance
// comes from its own checkout while the published claim supplies the base
// when the scenario has no intervening writer.
export async function claimedLaunchWithStoryCommit(
  origin: StartOrigin,
  server: DashboardServer,
  journey: {
    readonly host?: Host;
    readonly choices?: Choices;
    readonly storyWork?: CheckoutWork;
    readonly trunkWork?: CheckoutWork<"trunkTip">;
    readonly localWork?: CheckoutWork<"reviewedTip">;
    readonly checkQueuedClosures?: boolean;
  } = {},
) {
  const claimed = await claimedStoryBranchLaunch(
    server,
    journey.host,
    journey.choices,
  );
  const { workspace, branch, publishedSha } = claimed.start;
  const at = new Date().toISOString();
  const checkout = {
    integration: workspace,
    fixture: origin.machine,
    origin: origin.origin,
  };
  const storyWork =
    journey.storyWork ??
    makeMe.aCheckoutWork
      .committing("story", { at, files: { "story.txt": "story.txt\n" } })
      .please();
  await performCheckoutWork(checkout, storyWork);
  const { storyTip } = await performCheckoutWork(
    checkout,
    makeMe.aCheckoutWork
      .pushingToStoryBranch("storyTip", { at, branch })
      .please(),
  );
  const { reviewedTip } =
    journey.localWork === undefined
      ? { reviewedTip: storyTip }
      : await performCheckoutWork(checkout, journey.localWork);
  const { trunkTip } =
    journey.trunkWork === undefined
      ? { trunkTip: publishedSha }
      : await performCheckoutWork(
          { ...checkout, integration: origin.project },
          journey.trunkWork,
        );
  return storyBranchIntegration(
    origin,
    claimed,
    { storyTip, reviewedTip, trunkTip },
    journey.checkQueuedClosures,
  );
}

// Continues a real launch after the scenario has published its declared work.
export function storyBranchIntegration(
  origin: StartOrigin,
  claimed: Awaited<ReturnType<typeof claimedStoryBranchLaunch>>,
  {
    storyTip,
    reviewedTip = storyTip,
    trunkTip = claimed.start.publishedSha,
  }: {
    storyTip: string;
    reviewedTip?: string;
    trunkTip?: string;
  },
  checkQueuedClosures = false,
) {
  const { workspace, branch, identity } = claimed.start;
  const { host, landingContext } = claimed;
  const command = (publishedTip: string, context: readonly string[]) => {
    const publication = makeMe.aPublishedIntegration
      .with({ publishedTip, branch, targetRef: "refs/heads/main" })
      .please();
    return checkQueuedClosures
      ? checkedIntegrationCommand({
          host,
          workspace,
          ...publication,
          context,
        })
      : [
          process.execPath,
          path.join(
            installedSkillPath(
              host,
              { path: workspace, shown: workspace },
              "dough-execute-plan",
              "scripts",
            ),
            "history-preserving-publication.mjs",
          ),
          "integrate",
          "--workspace",
          workspace,
          "--published-tip",
          publication.publishedTip,
          "--branch",
          publication.branch,
          "--target-ref",
          publication.targetRef,
          ...context,
        ]
          .map(quote)
          .join(" ");
  };
  const landingContextFlag = ["--landing-context", landingContext];
  // First trunk publication omits --landing-context so an open first-landing
  // expectation supplies the prepared path; explicit context still wins.
  const integrate = (env = process.env) =>
    reportingChild(command(reviewedTip, []), origin.machine, env);
  const integrateWithContext = (env = process.env) =>
    reportingChild(
      command(reviewedTip, landingContextFlag),
      origin.machine,
      env,
    );
  return {
    ...claimed,
    workspace,
    branch,
    identity,
    storyTip,
    reviewedTip,
    trunkTip,
    integrate,
    integrateWithContext,
    // Publishes a later story branch tip to trunk with or without the
    // launch's landing context.
    laterTrunkPublication: ({ tip }: { tip: string }) => {
      const publish = (context: readonly string[]) =>
        reportingChild(command(tip, context), origin.machine);
      return {
        tip,
        withContext: () => publish(landingContextFlag),
        withoutContext: () => publish([]),
      };
    },
    integrated: async (env = process.env): Promise<unknown> => {
      const ran = await integrate(env);
      expect(ran.ok, ran.stderr).toBe(true);
      return JSON.parse(ran.stdout);
    },
  };
}

// Resolves that conflict in the workspace and answers the committed merge.
export const resolveMerge = (workspace: string) => {
  writeFileSync(path.join(workspace, "shared.txt"), "story and trunk\n");
  git(workspace, "add", "shared.txt");
  git(workspace, "commit", "--no-edit");
  return git(workspace, "rev-parse", "HEAD");
};
