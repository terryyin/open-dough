import { test as base, expect } from "../dashboardTest.ts";
import { holdSessionReads } from "../sessionStatePace.ts";

export { expect };

// A scenario can hold a session reread at the point it needs to observe
// pending confirmation. Teardown releases it if the scenario stops early.
export const test = base.extend<{
  holdReread: () => ReturnType<typeof holdSessionReads>;
}>({
  holdReread: async ({ page }, use) => {
    let held: Awaited<ReturnType<typeof holdSessionReads>> | undefined;
    try {
      await use(async () => {
        held = await holdSessionReads(page);
        return held;
      });
    } finally {
      held?.answer();
    }
  },
});
