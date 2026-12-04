// A scenario's machine for System settings Usage: the task history it
// retains, written before the preview server starts, and the Usage page
// object opened on that server. The machine closes when the scenario ends.
import type { Page } from "@playwright/test";
import {
  usageHistoryFile,
  writeUsageHistory,
} from "../../dashboard/server/usageHistory.ts";
import { systemSettingsMachine } from "../../dashboard/test-support/support/systemSettingsMachine.ts";
import { visitUsage } from "../../dashboard/test-support/support/systemSettingsUsagePage.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";

type UsageTask = ReturnType<typeof makeMe.aUsageTaskHistory.please>;
type UsageView = Awaited<ReturnType<typeof visitUsage>>;

export class UsageMachine {
  readonly #tasks: UsageTask[] = [];
  #machine: ReturnType<typeof systemSettingsMachine> | undefined;
  #usage: UsageView | undefined;

  retain(...tasks: UsageTask[]) {
    this.#tasks.push(...tasks);
  }

  async open(page: Page) {
    this.#machine = systemSettingsMachine();
    await writeUsageHistory(
      makeMe.aUsageHistory.with({ tasks: this.#tasks }).please(),
      usageHistoryFile(this.#machine.home),
    );
    const server = await this.#machine.start("preview");
    this.#usage = await visitUsage(page, server.baseURL);
  }

  get usage(): UsageView {
    if (this.#usage === undefined) {
      throw new Error("This scenario opened no Usage page.");
    }
    return this.#usage;
  }

  async close() {
    await this.#machine?.close();
  }
}
