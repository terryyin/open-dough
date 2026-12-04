// Steps that publish Doughnut and Open Dough with one shared story identity
// and move between Doughnut's story URL and the ordinary Boards.
import { remoteBranchHead } from "../../dashboard/server/gitTargetFetch.ts";
import { expect } from "../../dashboard/test-support/dashboardTest.ts";
import { doughnutRepository } from "../../dashboard/test-support/doughnutProject.ts";
import {
  notificationOrigins,
  notifiedIdentity,
  notifiedTitle,
  otherTitle,
} from "../../dashboard/test-support/notificationStoryJourney.ts";
import { defaultRepository } from "../../dashboard/test-support/publishedOriginBasics.ts";
import { gitHubRepositoryUrl } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { storyHistoryPage } from "../navigation/story-url-history-page.ts";
import { Given, Then, When } from "./fixtures.ts";

const repositories = {
  Doughnut: doughnutRepository,
  "Open Dough": defaultRepository,
};

Given(
  "Doughnut and Open Dough publish their work",
  async ({ page, afterGitHubStops, published, storyJourney }) => {
    const { other, target } = await notificationOrigins(
      page,
      afterGitHubStops,
      "Taken",
    );
    published.record("Doughnut", target.revisions.target, target.requests);
    published.record("Open Dough", other.revisions.other, other.requests);
    storyJourney.published(target);
  },
);

Then(
  "the two published Boards have distinct Git routes",
  async ({ dashboard, published }) => {
    for (const [project, repository] of Object.entries(repositories)) {
      const routedTrunk = await remoteBranchHead(
        gitHubRepositoryUrl(repository),
        "refs/heads/main",
        { cwd: dashboard.home, env: { HOME: dashboard.home }, maxBuffer: 4096 },
      );
      expect(routedTrunk).toBe(published.of(project).revision);
    }
  },
);

Given(
  "Git cannot reach Doughnut's published work for now",
  ({ storyJourney }) => {
    storyJourney.disconnect();
  },
);

Given("Doughnut's published work is available again", ({ storyJourney }) => {
  storyJourney.reconnect();
});

When(
  "the developer opens Doughnut's story URL",
  async ({ page, storyJourney }) => {
    storyJourney.opened(
      await storyHistoryPage(page).open("doughnut", notifiedIdentity),
    );
  },
);

Then("the destination reports a failed read", async ({ storyJourney }) => {
  await storyJourney.view.showsFailedRead();
});

When("the developer retries the destination", async ({ storyJourney }) => {
  await storyJourney.view.retry();
});

Then(
  /^Doughnut's story takes focus and cues its (?:arrival|return)$/,
  async ({ storyJourney }) => {
    await storyJourney.view.showsCuedDestination(
      "Doughnut",
      notifiedTitle,
      notifiedIdentity,
    );
  },
);

When("the developer reloads", async ({ storyJourney }) => {
  await storyJourney.view.reload();
});

Then("Doughnut's story is still the destination", async ({ storyJourney }) => {
  await storyJourney.view.showsDestination(
    "Doughnut",
    notifiedTitle,
    notifiedIdentity,
  );
});

When("the developer chooses Open Dough", async ({ storyJourney }) => {
  await storyJourney.view.choose("Open Dough");
});

Then(
  /^(?:the developer sees Open Dough's Board at an ordinary project URL|Open Dough's ordinary Board returns)$/,
  async ({ storyJourney }) => {
    await storyJourney.view.showsBoard("Open Dough", otherTitle);
  },
);

When("the developer goes Back", async ({ storyJourney }) => {
  await storyJourney.view.back();
});

When("the developer goes Forward", async ({ storyJourney }) => {
  await storyJourney.view.forward();
});
