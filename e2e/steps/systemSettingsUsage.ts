// Steps that retain a machine's usage task history and read it on System
// settings Usage.
import type { DataTable } from "playwright-bdd";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { Given, Then, When } from "./fixtures.ts";

Given("the page clock reads {string}", async ({ page }, time: string) => {
  await page.clock.install({ time: new Date(time) });
});

Given(
  "nine earlier tasks ended on consecutive October days from the 22nd",
  ({ usageMachine }) => {
    usageMachine.retain(
      ...[...Array<number>(9).keys()].map((at) =>
        makeMe.aUsageTaskHistory
          .identifiedAs(`earlier-${at}`)
          .endedAt(`2026-10-${String(at + 22)}T12:00:00.000Z`)
          .please(),
      ),
    );
  },
);

// A data table cell the step reads; a missing column is a feature mistake.
function cell(row: Record<string, string>, column: string): string {
  const value = row[column];
  if (value === undefined) throw new Error(`No "${column}" column`);
  return value;
}

Given(
  "these tasks ended with missing worker evidence:",
  ({ usageMachine }, table: DataTable) => {
    usageMachine.retain(
      ...table.hashes().map((task) =>
        makeMe.aUsageTaskHistory
          .identifiedAs(cell(task, "task"))
          .endedAt(cell(task, "ended"))
          .withWorkerGaps("missing-worker-evidence")
          .withUncachedInput(Number(cell(task, "uncached input")))
          .please(),
      ),
    );
  },
);

Given(
  "task {string} ended at {string}",
  ({ usageMachine }, id: string, at: string) => {
    usageMachine.retain(
      makeMe.aUsageTaskHistory.identifiedAs(id).endedAt(at).please(),
    );
  },
);

Given(
  "unpriced fast-tier task {string} ended at {string}",
  ({ usageMachine }, id: string, at: string) => {
    usageMachine.retain(
      makeMe.aUsageTaskHistory
        .identifiedAs(id)
        .endedAt(at)
        .withResponse({ serviceTier: "fast" })
        .please(),
    );
  },
);

When(
  "the developer opens Usage in System settings",
  async ({ page, usageMachine }) => {
    await usageMachine.open(page);
  },
);

Then(
  "Usage covers the last {int} days",
  async ({ usageMachine }, days: number) => {
    await usageMachine.usage.showsDays(String(days));
  },
);

Then(
  "the Usage cohort reads {string}",
  async ({ usageMachine }, note: string) => {
    await usageMachine.usage.showsCohortNote(note);
  },
);

Then(
  "the Usage median reads {string}",
  async ({ usageMachine }, median: string) => {
    await usageMachine.usage.showsMedian(median);
  },
);

When(
  "the developer selects the Usage point {string}",
  async ({ usageMachine }, readout: string) => {
    await usageMachine.usage.selectPoint(readout, "pointer");
  },
);

When(
  "the developer chooses the last {int} days of Usage",
  async ({ usageMachine }, days: number) => {
    await usageMachine.usage.chooseDays(String(days));
  },
);

Then("the Usage points read:", async ({ usageMachine }, table: DataTable) => {
  await usageMachine.usage.showsPoints(table.raw().flat());
});

Then("Usage shows no point detail", async ({ usageMachine }) => {
  await usageMachine.usage.showsNoDetail();
});
