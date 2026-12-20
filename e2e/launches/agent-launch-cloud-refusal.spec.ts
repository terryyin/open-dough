import { nextAcceptedAttempt } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import {
  parts,
  storyCardSessions,
} from "../../dashboard/test-support/dashboardPage.ts";
import { streamServerEnv } from "../../dashboard/test-support/revisionStreamJourney.ts";
import {
  pressStoryStart,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import { codexAttaches } from "../../dashboard/test-support/support/codexTerminal.ts";
import { keptLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { terminalScreen } from "../../dashboard/test-support/terminalScreen.ts";
import { openTerminalFromEntry } from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  cloudSubmissions,
  holdCloudTurnRefusal,
  prepareCloudProject,
  thread,
} from "./cloudCodex.ts";

test.use({
  preparationHost: "codex",
  preholdRevisionStreamSlots: false,
  extraEnv: { ...streamServerEnv, DOUGH_ALERT_CHECK_MS: "250" },
});

test("A Cloud model refusal after acknowledgment stays on the original session", async ({
  page,
  dashboard,
  origin,
  codexProtocol,
}) => {
  const { native, card, entry } =
    await test.step("Given Story A can start in Codex Cloud", async () => {
      const { native } = await prepareCloudProject({
        codexProtocol,
        page,
        origin,
      });
      const card = storyCard(parts(page).backlog, "Story A");
      return { native, card, entry: storyCardSessions(card) };
    });
  const { failure, releaseRefusal } =
    await test.step("And Codex will refuse the opening turn after acknowledging it", () => ({
      failure: "The requested model is unavailable (modelNotFound)",
      releaseRefusal: holdCloudTurnRefusal(dashboard.home),
    }));

  const attempt = await test.step("When I start Cloud refinement", async () => {
    const dialog = await (
      await pressStoryStart(card, "refinement")
    ).chooseCloud();
    const accepted = nextAcceptedAttempt(page);
    await dialog.start();
    return accepted;
  });
  await test.step("Then the session appears while Codex is still deciding the turn's outcome", async () => {
    expect(await settledOutcome(dashboard, attempt.id)).toMatchObject({
      kind: "launched",
      session: { host: "codex", sessionId: thread },
    });
    await expect(entry).toContainText("Codex Cloud");
    await expect(entry).not.toContainText(failure);
  });
  await test.step("When Codex reports that the opening turn failed", () => {
    releaseRefusal();
  });
  await test.step("Then the kept session records the refusal", async () => {
    const firstInput = {
      state: "confirmed",
      explanation: `Codex Cloud's opening turn failed. ${failure}`,
    };
    await expect
      .poll(() => keptLaunchRecords(dashboard))
      .toMatchObject([
        { session: { location: "cloud", sessionId: thread }, firstInput },
      ]);
  });
  await test.step("And the session shows the refusal", async () => {
    await expect(entry).toContainText(failure);
  });
  await test.step("When I reload the dashboard", async () => {
    await page.reload();
  });
  await test.step("Then the session still shows the refusal", async () => {
    await expect(entry).toContainText(failure);
  });
  await test.step("When I open the session's terminal", async () => {
    await openTerminalFromEntry(entry);
  });
  await test.step("Then the same thread opens after one opening submission", async () => {
    await terminalScreen(page).expectText("original retained history");
    expect(codexAttaches(native).map(({ args }) => args)).toEqual([
      ["resume", "--cloud", "--no-alt-screen", thread],
    ]);
    expect(cloudSubmissions(dashboard.home)).toHaveLength(1);
  });
});
