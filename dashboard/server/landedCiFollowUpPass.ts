// The automatic CI follow-up pass, run after each project's Landed collection
// (`./landedCiCollection.ts`): it observes requests and spends new allowances
// against the history the ordered pass left. Only a production project
// environment runs it.

import { homedir } from "node:os";
import type { PublishedSource } from "../src/publishedSource.ts";
import { ciConfiguration } from "./baseCiJudgment.ts";
import { collectCiFollowUps } from "./ciFollowUpCollection.ts";
import {
  configuredRepeatProvider,
  retainedRepeatProvider,
} from "./ciFollowUpProvider.ts";
import { landingCompletesStory } from "./completedStoryCapture.ts";
import { executionCheckout } from "./executionCheckout.ts";
import type { ProjectHistory } from "./landedCiHistoryStore.ts";
import { projectEnvironment } from "./projectConfiguration.ts";

export async function collectProjectCiFollowUps(
  source: PublishedSource,
  history: ProjectHistory,
  signal: AbortSignal,
): Promise<void> {
  if (projectEnvironment() !== "production") return;
  await collectCiFollowUps({
    source,
    history,
    signal,
    home: homedir(),
    configuredProvider: () =>
      configuredRepeatProvider(
        source,
        ciConfiguration(executionCheckout(source).path),
      ),
    retainedProvider: (request) => retainedRepeatProvider(source, request),
    matchesStoryCompletion: async (identity, capture, signal) =>
      (await landingCompletesStory(
        source,
        identity,
        capture,
        { remote: capture.remote, target: source.ref },
        signal,
      )) === "matched",
  });
}
