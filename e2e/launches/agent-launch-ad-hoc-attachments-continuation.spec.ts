// Unconfirmed Codex first input continued from Startup recovery resends the
// same Attached images paths while those files still exist (SEED-204 E7 /
// commitments 9a, 9c, 9d, 9e).

import { existsSync, readFileSync } from "node:fs";
import { attempts } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import { openTakenBacklog } from "../../dashboard/test-support/launchStoryCardPage.ts";
import { openStartSession } from "../../dashboard/test-support/startSessionPage.ts";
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
  const { dialog, instruction, attach, submit } = await openStartSession(
    page,
    "Open Dough",
    "codex",
  );
  await instruction.fill(text);
  await attach(picked);
  await submit();
  await expect(dialog).toBeHidden();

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
  const attachments = saved?.request.attachments ?? [];
  expect(attachments).toHaveLength(1);
  const [attachedPath] = attachments;
  if (attachedPath === undefined) throw new Error("Missing attachment path.");
  expectCopiedAttachmentPath(attachedPath, dashboard.home, "1-card.png");
  expect(readFileSync(attachedPath)).toEqual(pngA);
  const firstInput = saved?.firstInput;
  expect(firstInput).toMatchObject({ state: "awaiting" });
  expect(
    firstInput !== undefined &&
      "instruction" in firstInput &&
      typeof firstInput.instruction === "string"
      ? firstInput.instruction
      : "",
  ).toContain(attachedPath);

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
  expect(turns[1]?.params).toEqual(turns[0]?.params);
  const resent = turns[1]?.params["input"] as
    Array<{ type: string; text?: string }> | undefined;
  expect(resent?.[0]?.text).toContain(attachedPath);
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
