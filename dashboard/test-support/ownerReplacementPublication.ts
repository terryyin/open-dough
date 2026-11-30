// A held allocation can be read at its old pin after a new allocation of
// the same profile has reached the Board through the replacement owner.
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { renderSlicePlan } from "../../Distribution/tests/support/published-plan.mjs";
import { materializeRepository } from "../../Distribution/tests/support/repository-fixture.mjs";
import { dashboardEntry, recordsAt } from "./refreshJourney.ts";
import { sharedAgentPath } from "./support/sharedAllocationReads.ts";

const recordPath = ".planning/seeds/SEED-021-progress.md";
const planPath = ".planning/slice-plans/021-dashboard/PLAN.md";
export const takenAtA = "2026-10-07T08:55:00.000Z";
const takenAtB = "2026-10-07T08:56:00.000Z";
const profile = makeMe.anAgentProfile
  .executing({ name: "Yui", identity: dashboardEntry.identity })
  .please();

export function ownerReplacementPublication() {
  const history = makeMe.aRepository
    .withCheckoutIdentity({
      name: "Fixture Developer",
      email: "fixture@example.test",
      date: "2026-10-07T08:54:00.000Z",
    })
    .withRevision("allocationA", {
      agentProfiles: [profile],
      committer: {
        name: "First Developer",
        email: "first@example.test",
        date: takenAtA,
      },
    })
    .withRevision("A", {
      backlog: { taken: [dashboardEntry] },
      files: {
        [recordPath]: recordsAt("A")[recordPath] ?? "",
        [planPath]: renderSlicePlan(
          makeMe.aSlicePlan
            .with({
              slices: [
                makeMe.aPlanSlice
                  .with({
                    index: 1,
                    name: "Read the plan",
                    proof: "Browser proof.",
                  })
                  .please(),
              ],
            })
            .please(),
          { heading: "Slices" },
        ),
      },
      storyStates: [
        {
          identity: dashboardEntry.identity,
          href: dashboardEntry.href,
          ...makeMe.aStoryPreparation
            .plannedIn("../slice-plans/021-dashboard/PLAN.md")
            .please(),
        },
      ],
    })
    .withRevision("released", { remove: [sharedAgentPath] })
    .withRevision("allocationB", {
      agentProfiles: [profile],
      committer: {
        name: "Next Developer",
        email: "next@example.test",
        date: takenAtB,
      },
    })
    .withRevision("B", {
      files: { [recordPath]: recordsAt("B")[recordPath] ?? "" },
      storyStates: [
        {
          identity: dashboardEntry.identity,
          href: dashboardEntry.href,
          ...makeMe.aStoryPreparation
            .plannedIn("../slice-plans/021-dashboard/PLAN.md")
            .please(),
        },
      ],
    })
    .please();
  return materializeRepository(history);
}
