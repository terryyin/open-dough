// A machine whose Claude Code cloud launch runs through the real host adapter,
// real Git and a real terminal, with a controlled `claude` in it.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, onTestFinished } from "vitest";
import { closeClaudeCloudClients } from "../../server/hosts/claude/cloud.ts";
import { keptRecords } from "../../server/launchRecordStore.ts";
import { submissionCheckoutsRemoved } from "../../server/submissionCheckout.ts";
import {
  claudeCloudClient,
  claudeSubmissions,
} from "../../test-support/support/claudeCloudClient.ts";
import { cloudSubmissionCase, source } from "./cloudSubmissionCase.ts";

export async function claudeCloudCase() {
  const machine = await cloudSubmissionCase(undefined, "claude");
  onTestFinished(async () => {
    closeClaudeCloudClients();
    await submissionCheckoutsRemoved();
  });
  const submitted = machine.inMachine("submitted");
  const typed = machine.inMachine("typed");
  return {
    ...machine,
    folder: path.join(
      machine.home,
      ".open-dough/dashboard/cloud-submissions/claude/terryyin/open-dough/checkout",
    ),
    installClaude(act: string) {
      machine.executable("claude", claudeCloudClient(submitted, typed, act));
    },
    submissions: () => claudeSubmissions(submitted),
    // The client runs, once the published project has been copied for it.
    submitting: () =>
      expect
        .poll(() => claudeSubmissions(submitted), { timeout: 4_000 })
        .toHaveLength(1),
    // As the machine starts it, ended with the test whatever it waits for.
    start() {
      const launch = machine.start();
      onTestFinished(async () => {
        launch.close();
        await launch.settled;
      });
      return launch;
    },
    typed: () => (existsSync(typed) ? readFileSync(typed, "latin1") : ""),
    sessions: async () =>
      (await keptRecords(source.id)).map(({ session }) => session),
  };
}

// Prints `text` and exits.
export const printing = (text: string, code = 0) =>
  `show(${JSON.stringify(text)}); process.exit(${String(code)});`;

// Prints `text`, then never ends by itself; the launch wait does.
export const printingUntilTheWaitEnds = (text: string) =>
  `show(${JSON.stringify(text)}); fs.writeFileSync(process.env.DOUGH_TEST_LAUNCH_WAIT_END_FILE, ""); stay();`;

// Prints `text` only once it is told to stop, as output still on its way when
// the launch wait ends.
export const printingAfterTheWaitEnds = (text: string) =>
  `process.on("SIGHUP", () => { ${printing(text)} }); fs.writeFileSync(process.env.DOUGH_TEST_LAUNCH_WAIT_END_FILE, ""); stay();`;
