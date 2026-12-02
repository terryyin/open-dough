// The project row beside a Board of prepared stories holds the direction and
// no badge help.
import { createElement } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { ProjectActions } from "../../src/ProjectActions.tsx";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { story } from "../navigation/board-work.ts";

test("the project row of a Board with prepared stories offers no help control", async () => {
  const source = makeMe.aPublishedSource.openDough.please();
  const work = makeMe.aPublishedWork
    .with({
      ...makeMe.aPublishedWork.of(source).at("a".repeat(40)).please(),
      direction: "Keep the Board quiet.",
      backlog: [
        story("Record the ready interaction", 81, {
          preparation: {
            status: "recorded",
            refinement: "refined",
            approach: { kind: "planless" },
            assessment: {
              status: "ready",
              changedSinceReview: false,
              reasons: [],
            },
          },
        }),
      ],
    })
    .please();
  await mountComponent(
    createElement(ProjectActions, {
      source,
      work,
      feedbackMaintenance: undefined,
      hidden: false,
    }),
  );
  await expect
    .element(page.getByRole("heading", { name: "Near-future direction" }))
    .toBeVisible();
  expect(page.getByRole("button").all()).toEqual([]);
  expect(page.getByRole("dialog").all()).toEqual([]);
});
