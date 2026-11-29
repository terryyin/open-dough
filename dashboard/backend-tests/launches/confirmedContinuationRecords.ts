import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { LaunchAttemptRecord } from "../../src/launchOutcome.ts";
import type { LaunchRecord } from "../../src/launchRecord.ts";

type Source = { id: string };
type Story = { source: string; identity: string; title: string };

// The eligible own record sits among older, newer, and other-story records.
export function ownRecordCase(
  source: Source,
  story: Story,
  workflow: "execution" | "refinement",
  state: "interrupted" | "uncertain",
  confirmed = true,
) {
  const request = makeMe.aLaunchRequest.ofWorkflow(workflow, story).please();
  const when = Date.now();
  const at = new Date(when).toISOString();
  const builder = makeMe.anAcceptedAttempt
    .requesting(request)
    .acceptedAt(at)
    .workedBy({ pid: 2147483647, step: "launch", notedAt: at })
    .slowSince(at);
  if (state === "uncertain")
    builder
      .ended({
        kind: "uncertain",
        reason: "unconfirmed",
        explanation: "Interrupted handoff.",
      })
      .settledAt(at);
  const attempt = builder.please();
  const launch = (
    offset: number,
    selected = workflow,
    identity = story.identity,
  ) =>
    makeMe.aLaunchRecord
      .ofWorkflow(selected, { ...story, identity })
      .launchedAt(new Date(when + offset).toISOString());
  // A record from before explicit first-input state counts as delivered.
  const ownLaunch = launch(2).inCodexSession({ sessionId: "latest-eligible" });
  const own = (
    confirmed ? ownLaunch.withFirstInput({ state: "confirmed" }) : ownLaunch
  ).please();
  const records = {
    [source.id]: [
      launch(1).please(),
      launch(3, workflow === "execution" ? "refinement" : "execution").please(),
      own,
      launch(4, workflow, "SEED-053#other").please(),
      launch(-1).please(),
    ],
  };
  return { attempt, own, records };
}

export type OwnRecordCase = {
  attempt: LaunchAttemptRecord;
  own: LaunchRecord;
  records: Record<string, readonly LaunchRecord[]>;
};
