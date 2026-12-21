// Ad hoc Cursor Start session with a chosen model and only one attached
// image: the initial prompt is the Attached images path list
// (the numbered absolute path under the test HOME's launch-attachments
// folder), then reporting context and the Taken story line. The generic
// attachment journey is ./agent-launch-ad-hoc-attachments.spec.ts.

import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import {
  openProjectLaunch,
  startedSession,
} from "../../dashboard/test-support/startSessionPage.ts";
import {
  deploymentCursorTest as test,
  expect,
  keptRecord,
} from "../../dashboard/test-support/support/cursorStart.ts";
import {
  adHocDeveloperInput,
  expectAdHocReportingInput,
} from "../../dashboard/test-support/support/reportingInputAssertions.ts";
import { cursorInitialPromptArgs } from "../../dashboard/server/hosts/cursor/command.ts";
import {
  expectCopiedAttachmentPath,
  pngA,
  writePickedImages,
} from "../../dashboard/test-support/support/launchAttachmentFixtures.ts";

test("Cursor Start session with a chosen model and only an image is admitted", async ({
  page,
  dashboard,
  origin,
  cursor,
}, testInfo) => {
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: origin.revision("base"),
    repository: "terryyin/open-dough",
    follows: true,
  });
  await page.goto("/");

  const picked = writePickedImages(testInfo, [
    { name: "card.png", bytes: pngA },
  ]);

  const launch = await openProjectLaunch(page, "Open Dough", "cursor");
  await launch.chooseModel("gpt-5.2");
  await expect(launch.draft).toHaveValue("");
  await launch.attach(picked);
  await launch.start();
  await startedSession(page);

  await expect.poll(() => cursor.attaches()).toHaveLength(1);
  const client = cursor.attaches()[0];
  if (client === undefined) {
    throw new Error("Cursor did not start a terminal client.");
  }
  const prompt = client.args.at(-1) ?? "";
  expect(cursor.input(client.pid)).toBe("");
  const record = keptRecord(dashboard.home);

  expect(record.request.model).toBe("gpt-5.2");

  const expectedPrefix = "Attached images:\n1. ";
  const images = adHocDeveloperInput(prompt);
  expect(images.startsWith(expectedPrefix)).toBe(true);
  const attachedPath = images.slice(expectedPrefix.length);
  expectAdHocReportingInput(prompt, images, record.request, dashboard);
  expectCopiedAttachmentPath(attachedPath, dashboard.home, "1-card.png");
  expect(record.request.attachments).toEqual([attachedPath]);
  expect(client.args).toEqual([
    "--session-id",
    client.sessionId,
    "--cwd",
    origin.project,
    "--model",
    "gpt-5.2",
    ...cursorInitialPromptArgs(prompt),
  ]);
  expect(cursor.calls()).toEqual([]);
});
