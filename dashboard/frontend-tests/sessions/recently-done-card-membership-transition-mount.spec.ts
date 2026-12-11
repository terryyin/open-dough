// The Done card tracks open follow-ups while their entries stay in place.
import { expect, onTestFinished, test, vi } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import {
  catalogs,
  followUp,
  other,
  source,
} from "./recently-done-card-membership-mount-page.ts";
import {
  doneCard,
  heldSessions,
  standaloneName,
} from "./recently-done-column-page.ts";
import {
  machineReader,
  mountSessions,
  pollNow,
} from "./recently-done-sidebar-mount-page.ts";

test("a Done story counts its open follow-ups as they close and reopen in place", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const first = "Tighten the pause wording";
  const second = "Show when the pause ends";
  const earlier = "Explain the pause controls";
  const firstOpen = followUp(first, undefined);
  const secondOpen = followUp(second, undefined);
  const firstDone = followUp(first, minutesAgo(40));
  const secondDone = followUp(second, minutesAgo(39));
  const withOtherFollowUps = () =>
    makeMe.aMachineAnswer
      .observingDone(followUp(earlier, minutesAgo(50)))
      .observingOpen(
        followUp("Document column focus", undefined, {
          identity: other.identity,
        }),
        followUp("Document the project switch", undefined, {
          project: "doughnut",
        }),
      );
  const machine = machineReader(
    withOtherFollowUps()
      .observingOpen(firstOpen)
      .observingUnavailable(secondOpen)
      .please(),
  );
  await mountSessions(
    machine,
    catalogs({ "open-dough": [source, other], doughnut: [source] }),
  );
  const card = doneCard(source.title);
  const entry = (title: string) =>
    card.getByRole("article", { name: standaloneName(title), exact: true });
  const oneOpen = card.getByText("1 open follow-up", { exact: true });
  const working = entry(first).getByText("Working", { exact: true });
  await expect.element(working).toBeVisible();
  await expect
    .element(card.getByText("2 open follow-ups", { exact: true }))
    .toBeVisible();

  machine.answer(
    withOtherFollowUps()
      .observingDone(firstDone)
      .observingUnavailable(secondOpen)
      .please(),
  );
  await expect
    .poll(() => {
      pollNow();
      return oneOpen.query() !== null;
    })
    .toBe(true);

  machine.answer(
    withOtherFollowUps().observingDone(firstDone, secondDone).please(),
  );
  const secondMarkedDone = entry(second).getByText("Done", { exact: true });
  await expect
    .poll(() => {
      pollNow();
      return secondMarkedDone.query() !== null;
    })
    .toBe(true);
  await expect
    .element(card.getByText(/^\d+ open follow-ups?$/))
    .not.toBeInTheDocument();
  await expect
    .element(entry(first).getByText("Done", { exact: true }))
    .toBeVisible();

  machine.answer(
    withOtherFollowUps()
      .observingOpen(firstOpen)
      .observingDone(secondDone)
      .please(),
  );
  await expect
    .poll(() => {
      pollNow();
      return working.query() !== null;
    })
    .toBe(true);
  await expect.element(oneOpen).toBeVisible();
  expect(heldSessions(source.title).all()).toHaveLength(3);
  const board = page.getByRole("region", { name: "Board", exact: true });
  for (const title of [first, second, earlier]) {
    await expect.element(entry(title)).toBeVisible();
    const onBoard = board.getByRole("article", {
      name: standaloneName(title),
      exact: true,
    });
    expect(onBoard.all()).toHaveLength(1);
  }
});
