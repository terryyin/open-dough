// Only background production collection may spend an admitted receipt.
import { spendRepeat } from "./ciFollowUpAdmission.ts";
import { updateRepeat, retainRepeatAssessment } from "./ciFollowUpRetention.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import type { LaunchLanding } from "../src/launchLanding.ts";
import type { ProjectHistory } from "./landedCiHistoryStore.ts";
import { keptLandingReferences } from "./landedCiHistoryStore.ts";
import { repeatDecisionOf } from "./ciFollowUpDecision.ts";
import type { RepeatProvider } from "./ciFollowUpProvider.ts";
import {
  followUpKey,
  readFollowUps,
  type FollowUpSaved,
  type RepeatRequest,
} from "./ciFollowUpStore.ts";

type FollowUpCollection = {
  readonly source: Pick<PublishedSource, "id" | "ref">;
  readonly history: ProjectHistory;
  readonly home: string;
  readonly configuredProvider: () => RepeatProvider | undefined;
  readonly retainedProvider: (request: RepeatRequest) => RepeatProvider;
  readonly matchesStoryCompletion: (
    identity: string,
    capture: LaunchLanding,
    signal: AbortSignal,
  ) => Promise<boolean>;
  readonly signal: AbortSignal;
  readonly saved?: FollowUpSaved;
};

export async function collectCiFollowUps({
  source,
  history,
  home,
  configuredProvider,
  retainedProvider,
  matchesStoryCompletion,
  signal,
  saved,
}: FollowUpCollection): Promise<void> {
  const ended = () => signal.aborted;
  const held = await readFollowUps(home);
  if (held.kind !== "document") return;
  // Already spent requests stay observable after chart pruning.
  for (const [key, landing] of Object.entries(held.document.landings)) {
    const request = landing.request;
    if (
      landing.project !== source.id ||
      request === undefined ||
      request.outcome.settled === true ||
      ["slow", "recovered"].includes(request.outcome.kind) ||
      request.submission.kind === "refused"
    )
      continue;
    const outcome = await retainedProvider(request).observe(request, signal);
    if (ended()) return;
    await updateRepeat(
      key,
      (current) =>
        current.outcome.settled === true ||
        ["slow", "recovered"].includes(current.outcome.kind)
          ? current
          : { ...current, outcome },
      home,
      saved,
    );
  }
  const provider = configuredProvider();
  if (provider === undefined) return;
  for (const landing of keptLandingReferences(history)) {
    if (ended()) return;
    if (landing.target !== `refs/heads/${source.ref}`) continue;
    const key = followUpKey(source.id, landing);
    const admitted = held.document.landings[key];
    if (
      admitted?.eligible !== true ||
      admitted.request !== undefined ||
      !admitted.receipts.includes(landing.receipt)
    )
      continue;
    const decision = repeatDecisionOf(history, landing.receipt);
    if (
      decision === undefined ||
      admitted.capture === undefined ||
      landing.identity === undefined
    )
      continue;
    if (
      !(await matchesStoryCompletion(
        landing.identity,
        admitted.capture,
        signal,
      ))
    )
      continue;
    try {
      const request = await provider.prepare(decision, signal);
      if (typeof request === "string") {
        await retainRepeatAssessment(
          key,
          {
            ...decision,
            explanation: request,
          },
          home,
          saved,
        );
        continue;
      }
      if (!(await spendRepeat(source.id, landing, request, home, saved)))
        continue;
      // An interruption here deliberately spends the allowance without sending.
      if (ended()) return;
      const submission = await provider.submit(request, signal);
      // A command may translate cancellation into an uncertain reply. The
      // stopped collection still leaves its durable intent for the next owner.
      if (ended()) return;
      const { explanation } = submission;
      await updateRepeat(
        key,
        (saved) => ({
          ...saved,
          submission,
          outcome: { kind: "unverified", explanation },
        }),
        home,
        saved,
      );
    } catch {
      // Failed reads admit nothing. A spent intent can only be observed later.
      if (!ended())
        await retainRepeatAssessment(
          key,
          {
            ...decision,
            explanation: provider.preparationFailure,
          },
          home,
          saved,
        );
    }
  }
}
