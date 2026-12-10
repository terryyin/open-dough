// Codex ad hoc first input puts typed text and the numbered Attached images
// list in its text item. Continued from Startup recovery, an unconfirmed
// input resends the same bytes while those files still exist (SEED-204 E7 /
// commitments 9a, 9c, 9d, 9e).

import { existsSync, readFileSync } from "node:fs";
import { attempts } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import { openTakenBacklog } from "../../dashboard/test-support/launchStoryCardPage.ts";
import { openProjectLaunch } from "../../dashboard/test-support/startSessionPage.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import { needsReconciliation } from "../../dashboard/test-support/responsiveRecovery.ts";
import {
  expectCopiedAttachmentPath,
  launchAttachmentClaimsRoot,
  launchAttachmentsRoot,
  listedMachineDirs,
  pngA,
  writePickedImages,
} from "../../dashboard/test-support/support/launchAttachmentFixtures.ts";
import {
  expect,
  stored,
  test,
} from "../../dashboard/test-support/support/codexLaunch.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";

test.use({ projectFolders: ["open-dough"] });

test("unconfirmed Codex first input continued from Startup recovery resends the same attachment paths", async ({
  page,
  dashboard,
  codexProtocol,
  launchJourney,
}, testInfo) => {
  const native = codexProtocol;
  if (native === undefined) throw new Error("Missing native fixture.");
  native.refuseInput = true;

  await openTakenBacklog(page, launchJourney);
  const picked = writePickedImages(testInfo, [
    { name: "card.png", bytes: pngA },
  ]);
  const text = "Why is this card clipped?";
  const launch = await openProjectLaunch(page, "Open Dough", "codex");
  await launch.showsName("Start a session in Open Dough in Codex");
  await launch.fillDraft(text);
  await launch.attach(picked);
  await launch.start();
  await launch.expectHidden();

  // The start publishes a real Take before the native exchange settles it.
  const recovery = parts(page).startupRecovery;
  await expect(recovery).toContainText(needsReconciliation, {
    timeout: launchWaitMs,
  });
  expect((await attempts(dashboard))[0]?.outcome?.kind).toBe("uncertain");
  await expect
    .poll(() => {
      try {
        return stored(dashboard.home)[0]?.firstInput?.state;
      } catch {
        return undefined;
      }
    })
    .toBe("awaiting");
  const [uncertain] = await attempts(dashboard);
  const saved = stored(dashboard.home)[0];
  const initialTurns = native.calls.filter(
    (call) => call.method === "turn/start",
  );
  expect(initialTurns).toHaveLength(1);
  const [turn] = initialTurns;
  const input = turn?.params["input"] as
    Array<{ type: string; text?: string }> | undefined;
  expect(input?.[0]?.type).toBe("text");
  const prompt = input?.[0]?.text ?? "";
  const prefix = `${text}\n\nAttached images:\n1. `;
  expect(prompt.slice(0, prefix.length)).toBe(prefix);
  // Ad hoc can append reporting after the developer part's numbered list.
  const attachedPath = prompt.slice(prefix.length).split("\n\n")[0] ?? "";
  expectCopiedAttachmentPath(attachedPath, dashboard.home, "1-card.png");
  expect(saved?.request.attachments).toEqual([attachedPath]);
  expect(readFileSync(attachedPath)).toEqual(pngA);
  const firstInput = saved?.firstInput;
  expect(firstInput).toMatchObject({ state: "awaiting", instruction: prompt });

  native.refuseInput = false;
  await recovery
    .getByRole("button", {
      name: "Continue session start of Ad hoc session",
    })
    .click();
  await expect(parts(page).startupRecovery).toHaveCount(0, { timeout: 30_000 });

  await expect
    .poll(() => native.calls.filter((call) => call.method === "turn/start"))
    .toHaveLength(2);
  const turns = native.calls.filter((call) => call.method === "turn/start");
  expect(turns[1]?.params).toEqual(turn?.params);
  expect(existsSync(attachedPath)).toBe(true);
  expect(readFileSync(attachedPath)).toEqual(pngA);
  expect(listedMachineDirs(launchAttachmentsRoot(dashboard.home))).toHaveLength(
    1,
  );
  expect(listedMachineDirs(launchAttachmentClaimsRoot(dashboard.home))).toEqual(
    [],
  );
  // Continuation can finish the turn before the attempt record settles from
  // running/launch to launched; wait for that before asserting the shape.
  await expect
    .poll(async () => (await attempts(dashboard))[0]?.outcome?.kind)
    .toBe("launched");
  expect(await attempts(dashboard)).toEqual([
    expect.objectContaining({
      id: uncertain?.id,
      outcome: expect.objectContaining({ kind: "launched" }),
    }),
  ]);
});
