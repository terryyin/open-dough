// The one test every step binds to: playwright-bdd's own test merged with
// the dashboard journey fixtures (../../dashboard/test-support/dashboardTest.ts),
// so any feature's steps use the same `page` and servers a spec does.
import { mergeTests } from "@playwright/test";
import { createBdd, test as bddTest } from "playwright-bdd";
import { test as dashboardTest } from "../../dashboard/test-support/dashboardTest.ts";

// What a scenario's starting conditions published, for its outcomes to
// compare with; each scenario starts with its own.
class Published {
  #revision: string | undefined;

  record(revision: string) {
    this.#revision = revision;
  }

  get revision() {
    if (this.#revision === undefined) {
      throw new Error("No starting condition of this scenario published.");
    }
    return this.#revision;
  }
}

export const test = mergeTests(bddTest, dashboardTest).extend<{
  published: Published;
}>({
  // Playwright's fixture API requires the empty destructuring pattern.
  // eslint-disable-next-line no-empty-pattern
  published: async ({}, use) => {
    await use(new Published());
  },
});

export const { Given, When, Then } = createBdd(test);
