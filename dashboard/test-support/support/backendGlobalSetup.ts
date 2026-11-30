// The Dashboard Backend Test run's setup, shared by both of its engines
// (../../backend.playwright.config.ts, ../../backend.vitest.config.mts).
// Its workers start dashboard servers, real Git origins and synthetic hosts,
// prepared as for any such run (./serviceRunSetup.ts), and may request only
// what backend specs serve from: the server bundle, the app build a preview
// serves, the installed start origins, the published main sources and the
// story-columns history. A spec requesting an artifact this run does not
// register fails naming it
// (./runArtifacts.ts). Its run identity and teardown are the shared run
// lifecycle's (./runLifecycle.ts).

import type { FullConfig } from "@playwright/test";
import type { TestProject } from "vitest/node";
import { storyColumnsPrefixArtifact } from "../launchJourney.ts";
import { dashboardAppArtifact } from "./dashboardBuild.ts";
import { publishedMainSourceArtifact } from "./publishedMainSource.ts";
import { serverBundleArtifact } from "./serverBundle.ts";
import { ownServiceRun } from "./serviceRunSetup.ts";
import { startOriginArtifacts } from "./startOriginPreparation.ts";

export default async function backendGlobalSetup(
  runner: FullConfig | TestProject,
): Promise<(() => Promise<void>) | undefined> {
  const teardown = await ownServiceRun(
    new Map([
      serverBundleArtifact(),
      dashboardAppArtifact(),
      ...startOriginArtifacts(),
      publishedMainSourceArtifact(),
      publishedMainSourceArtifact(undefined, "application"),
      storyColumnsPrefixArtifact(),
    ]),
  );
  if ("vitest" in runner) {
    // Vitest's worker pool still owns its fork watchdog during global teardown.
    runner.vitest.onClose(teardown);
    return;
  }
  return teardown;
}
