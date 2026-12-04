// The one test every step binds to: playwright-bdd's own test merged with
// the dashboard journey fixtures (../../dashboard/test-support/dashboardTest.ts),
// so any feature's steps use the same `page` and servers a spec does.
import { mergeTests } from "@playwright/test";
import { createBdd, test as bddTest } from "playwright-bdd";
import { test as dashboardTest } from "../../dashboard/test-support/dashboardTest.ts";
import { Published } from "./published.ts";
import { StoryJourney } from "./storyJourney.ts";
import { UsageMachine } from "./usageMachine.ts";

export const test = mergeTests(bddTest, dashboardTest).extend<{
  published: Published;
  storyJourney: StoryJourney;
  usageMachine: UsageMachine;
}>({
  // Browser options a scenario's tag asks for, in place of a spec's `test.use`.
  viewport: async ({ $tags, viewport }, use) => {
    const wideBoard = { width: 1440, height: 1100 };
    await use($tags.includes("@wide-board") ? wideBoard : viewport);
  },
  timezoneId: async ({ $tags, timezoneId }, use) => {
    await use(
      $tags.includes("@new-york-time") ? "America/New_York" : timezoneId,
    );
  },
  // Playwright's fixture API requires the empty destructuring pattern.
  // eslint-disable-next-line no-empty-pattern
  published: async ({}, use) => {
    await use(new Published());
  },
  // eslint-disable-next-line no-empty-pattern
  storyJourney: async ({}, use) => {
    await use(new StoryJourney());
  },
  // eslint-disable-next-line no-empty-pattern
  usageMachine: async ({}, use) => {
    const machine = new UsageMachine();
    await use(machine);
    await machine.close();
  },
});

export const { Given, When, Then } = createBdd(test);
