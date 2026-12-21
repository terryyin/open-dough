// Startup recovery of a cloud start whose session was never confirmed: only the
// developer can say that none started, and the story stays blocked until then.
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import {
  agentNoSessionEndpoint,
  type VerifiedAnswer,
} from "../../src/agentLaunch.ts";
import { mountStoryStartup } from "./story-startup-page.ts";

const entry = makeMe.aWorkEntry
  .with({
    identity: "SEED-B#b",
    title: "Keep an uncertain start protected",
    dependencies: { status: "not-recorded", entries: [], blocking: [] },
  })
  .please();
const project = makeMe.aPublishedSource.openDough.please();

const cloudStart = (host: "claude" | "codex") =>
  makeMe.anAcceptedAttempt.requesting(
    makeMe.aLaunchRequest
      .executing({ ...entry, host })
      .inTheCloudAt("b".repeat(40))
      .please(),
  );
const timedOut = () =>
  cloudStart("claude").ended({
    kind: "uncertain",
    reason: "timed-out",
    explanation: "No session was confirmed.",
  });

async function mountUnconfirmed(start: ReturnType<typeof cloudStart>) {
  const attempt = makeMe.anAttemptObservation
    .of(start.please())
    .owned(false)
    .running(false)
    .please();
  const ui = await mountStoryStartup(entry, {
    machine: makeMe.aMachineAnswer.answeringAttempts(attempt).please(),
  });
  const confirm = ui.recovery.getByRole("button", {
    name: `No session started for execution start of ${entry.title} (${entry.identity})`,
  });
  return { ...ui, attempt, confirm };
}

function answering(answer: VerifiedAnswer) {
  const fetched = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(Response.json(answer));
  onTestFinished(() => {
    fetched.mockRestore();
  });
  return fetched;
}

test.each([
  {
    state: "an uncertain Claude",
    start: timedOut(),
    cloud: "Claude Code cloud",
    where: "https://claude.ai/code",
  },
  {
    state: "an interrupted Codex",
    start: cloudStart("codex"),
    cloud: "Codex Cloud",
    where: "Codex Cloud's own history",
  },
])(
  "$state cloud start offers No session started instead of Continue and says where to look first",
  async ({ start, cloud, where }) => {
    const ui = await mountUnconfirmed(start);

    await expect
      .element(ui.confirm)
      .toHaveAccessibleDescription(
        `This dashboard cannot look up ${cloud} sessions. Check ${where} for this one. Confirm only if you find none: then you can start the story again, and if this start did open a session, a second one costs usage too.`,
      );
    await expect
      .element(ui.recovery.getByRole("button", { name: /^Continue/ }))
      .not.toBeInTheDocument();
    await expect
      .element(ui.recovery.getByRole("button", { name: /^Recheck / }))
      .toBeEnabled();
    expect(ui.recovery.element().textContent).not.toContain("claude agents");
    await expect
      .element(
        ui.card.getByText(
          /Recheck it, or confirm that no session started, under Startup recovery/,
        ),
      )
      .toBeVisible();
  },
);

test.each([
  { state: "an uncertain", start: timedOut() },
  { state: "an interrupted", start: cloudStart("codex") },
])(
  "confirming that $state cloud start opened no session returns the story's Starts and starts nothing",
  async ({ start }) => {
    const ui = await mountUnconfirmed(start);
    const settled = makeMe.anAttemptObservation
      .of(
        start
          .ended({
            kind: "failed",
            reason: "no-session-confirmed",
            explanation: "You confirmed that no session started.",
          })
          .settledAt("2026-12-21T00:00:00.000Z")
          .reconciledAt("2026-12-21T00:00:01.000Z")
          .please(),
      )
      .owned(false)
      .running(false)
      .please();
    const fetched = answering({ kind: "settled", attempt: settled });
    await expect.element(ui.execution).toBeDisabled();
    await expect.element(ui.refinement).toBeDisabled();

    await ui.confirm.click();

    await expect.poll(() => ui.reread).toHaveBeenCalledOnce();
    expect(fetched).toHaveBeenCalledExactlyOnceWith(
      agentNoSessionEndpoint,
      expect.objectContaining({
        body: JSON.stringify({ source: project.id, attempt: ui.attempt.id }),
      }),
    );
    ui.read(makeMe.aMachineAnswer.answeringAttempts(settled).please());
    await expect.element(ui.recovery).not.toBeInTheDocument();
    await expect.element(ui.execution).toBeEnabled();
    await expect.element(ui.refinement).toBeEnabled();
    expect(ui.accept).not.toHaveBeenCalled();
  },
);

test("a refused No session started keeps the start and says why", async () => {
  const ui = await mountUnconfirmed(timedOut());
  answering({
    kind: "unresolved",
    explanation: "This start is already running on this machine.",
  });

  await ui.confirm.click();

  await expect
    .element(
      ui.recovery.getByText(/This start is already running on this machine\./),
    )
    .toBeVisible();
  await expect.element(ui.confirm).toBeEnabled();
  await expect.element(ui.refinement).toBeDisabled();
});
