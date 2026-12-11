// Independent ledger readers and spenders; IPC is the durable-spend barrier.
import { readFollowUps } from "../../../dashboard/server/ciFollowUpStore.ts";
import { spendRepeat } from "../../../dashboard/server/ciFollowUpAdmission.ts";
process.once("message", async (input) => {
  try {
    const waitForKill = input.action === "crash-before-send";
    let answer;
    if (input.action === "spend" || waitForKill)
      answer = await spendRepeat(input.project, input.landing, input.request);
    else if (input.action === "read") answer = await readFollowUps();
    else throw new Error(`Unknown ledger action: ${input.action}`);
    // Hold the IPC barrier after the one-shot listener has been removed.
    if (waitForKill) process.channel.ref();
    process.send({ ok: true, answer });
    if (!waitForKill) process.disconnect();
  } catch (error) {
    process.send({ ok: false, error: error.message });
    process.disconnect();
  }
});
