// A claimed Story Branch Mode launch over the real installed start and bare
// origin (./startOrigin.ts), and its trunk integration through the installed
// `history-preserving-publication.mjs integrate`.
import { mkdirSync, writeFileSync } from "node:fs";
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
import { commit, git } from "./launchLanding.ts";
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
  return { record, start, reporting, landingContext };
}

function anotherWriterClone(origin: StartOrigin, name: string) {
  const writer = path.join(origin.machine, `writer-${name}`);
  mkdirSync(writer);
  git(writer, "clone", "--quiet", origin.origin, ".");
  git(writer, "config", "user.name", "Another Writer");
  git(writer, "config", "user.email", "writer@example.test");
  return writer;
}

export function trunkCommitFromAnotherWriter(
  origin: StartOrigin,
  name: string,
  alsoChanging?: (writer: string) => void,
) {
  const writer = anotherWriterClone(origin, name);
  writeFileSync(path.join(writer, name), `${name}\n`);
  alsoChanging?.(writer);
  git(writer, "add", "-A");
  git(writer, "commit", "-m", `Trunk ${name}`);
  git(writer, "push", "origin", "HEAD:refs/heads/main");
  return git(writer, "rev-parse", "HEAD");
}

// A claimed launch whose story commit is on its remote branch, trunk having
// advanced meanwhile unless told otherwise, and the installed integration
// command for it. Declared story work precedes the branch push, and local
// work follows it.
export async function claimedLaunchWithStoryCommit(
  origin: StartOrigin,
  server: DashboardServer,
  trunkAdvanced = true,
  journey: {
    readonly host?: Host;
    readonly choices?: Choices;
    readonly storyWork?: CheckoutWork | ((workspace: string) => void);
    readonly trunkWork?: CheckoutWork<"trunkTip"> | ((writer: string) => void);
    readonly localWork?:
      CheckoutWork<"reviewedTip"> | ((workspace: string) => void);
    readonly checkQueuedClosures?: boolean;
  } = {},
) {
  const host = journey.host ?? "claude";
  const claimed = await claimedStoryBranchLaunch(server, host, journey.choices);
  const { start, landingContext } = claimed;
  const { workspace, branch, identity } = start;
  const at = new Date().toISOString();
  const checkout = {
    integration: workspace,
    fixture: origin.machine,
    origin: origin.origin,
  };
  const { storyWork, localWork, trunkWork } = journey;
  await performCheckoutWork(checkout, [
    ...makeMe.aCheckoutWork
      .committing("story", {
        at,
        files: { "story.txt": "story.txt\n" },
      })
      .please(),
    ...(typeof storyWork === "function" ? [] : (storyWork ?? [])),
  ]);
  if (typeof storyWork === "function") storyWork(workspace);
  const { storyTip } = await performCheckoutWork(
    checkout,
    makeMe.aCheckoutWork
      .pushingToStoryBranch("storyTip", { at, branch })
      .please(),
  );
  let reviewedTip = storyTip;
  if (typeof localWork === "function") {
    localWork(workspace);
    reviewedTip = git(workspace, "rev-parse", "HEAD");
  } else if (localWork !== undefined) {
    ({ reviewedTip } = await performCheckoutWork(checkout, localWork));
  }
  let trunkTip = start.publishedSha;
  if (trunkAdvanced) {
    trunkTip =
      typeof trunkWork === "function"
        ? trunkCommitFromAnotherWriter(origin, "trunk-only.txt", trunkWork)
        : (
            await performCheckoutWork(
              { ...checkout, integration: origin.project },
              trunkWork ??
                makeMe.aCheckoutWork
                  .publishingTrunkWork("trunkTip", {
                    at,
                    files: { "trunk-only.txt": "trunk-only.txt\n" },
                  })
                  .please(),
            )
          ).trunkTip;
  }
  const command = (publishedTip: string, context: readonly string[]) => {
    const publication = makeMe.aPublishedIntegration
      .with({ publishedTip, branch, targetRef: "refs/heads/main" })
      .please();
    return journey.checkQueuedClosures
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
    laterTrunkPublication: (work: string | { tip: string }) => {
      const tip = typeof work === "string" ? commit(workspace, work) : work.tip;
      if (typeof work === "string")
        git(workspace, "push", "origin", `HEAD:refs/heads/${branch}`);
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
