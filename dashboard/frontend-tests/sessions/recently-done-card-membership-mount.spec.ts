// A closed story follow-up joins only its listed same-project source Done
// card on the mounted Board, over typed machine answers and published done
// catalogs; another story's or project's and an unlisted source's stay apart,
// and a kept counterpart stands for its published record there.
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import { sessionListing } from "../../src/sessionListing.ts";
import { foundSession } from "./retained-session-card.ts";
import { sessionKey } from "../../src/sessionReference.ts";
import {
  catalogs,
  followUp,
  mountKeptCounterpart,
  other,
  source,
} from "./recently-done-card-membership-mount-page.ts";
import {
  doneCard,
  heldSessions,
  standaloneEntry,
  standaloneName,
  topLevelEntries,
} from "./recently-done-column-page.ts";
import { mountSessions } from "./recently-done-sidebar-mount-page.ts";
import { selectedStoryAction } from "../page-objects/storyActions.ts";

test("card and file follow-ups of one story share its Done card, newest first, and are listed once", async () => {
  const cardTitle = "Card follow-up of the pause";
  const fileTitle = "File follow-up of the pause";
  await mountSessions(
    makeMe.aMachineAnswer
      .observingDone(
        followUp(cardTitle, minutesAgo(50), { bound: true }),
        followUp(fileTitle, minutesAgo(45), { file: true }),
      )
      .please(),
    catalogs({ "open-dough": [source] }),
  );

  await expect.poll(() => heldSessions(source.title).all()).toHaveLength(2);
  await expect
    .element(heldSessions(source.title).nth(0))
    .toHaveAccessibleName(standaloneName(fileTitle));
  await expect
    .element(heldSessions(source.title).nth(1))
    .toHaveAccessibleName(standaloneName(cardTitle));
  for (const title of [cardTitle, fileTitle])
    expect(standaloneEntry(title).all()).toHaveLength(1);
});

test("another story's and another project's closed follow-ups stay off the card", async () => {
  const ownTitle = "Own story follow-up";
  const otherTitle = "Other story follow-up";
  const otherProjectTitle = "Other project follow-up";
  await mountSessions(
    makeMe.aMachineAnswer
      .observingDone(
        followUp(ownTitle, minutesAgo(30)),
        followUp(otherTitle, minutesAgo(29), {
          identity: other.identity,
        }),
        followUp(otherProjectTitle, minutesAgo(28), {
          project: "doughnut",
        }),
      )
      .please(),
    catalogs({ "open-dough": [source, other], doughnut: [source] }),
  );

  await expect
    .element(heldSessions(source.title))
    .toHaveAccessibleName(standaloneName(ownTitle));
  await expect
    .element(heldSessions(other.title))
    .toHaveAccessibleName(standaloneName(otherTitle));
  expect(standaloneEntry(otherProjectTitle).all()).toHaveLength(0);
});

test("a closed follow-up whose source card is not listed leaves no Board entry", async () => {
  const title = "Follow-up of an unlisted source";
  await mountSessions(
    makeMe.aMachineAnswer
      .observingDone(
        followUp(title, minutesAgo(20), {
          identity: "SEED-399#unlisted-source",
        }),
      )
      .please(),
    catalogs({ "open-dough": [source] }),
  );

  expect(standaloneEntry(title).all()).toHaveLength(0);
  await expect.element(doneCard(source.title)).toBeVisible();
  expect(heldSessions(source.title).all()).toHaveLength(0);
});

test("a card holding a closed follow-up offers only the story's own sessions as attachments", async () => {
  const followTitle = "Nested follow-up must not enter context";
  const own = makeMe.aLaunchRecord
    .executing(source)
    .inClaudeSession({ sessionId: "source-own-session" })
    .launchedAt(minutesAgo(120))
    .completedWith({ message: "" })
    .markedDoneAt(minutesAgo(115))
    .please();
  const retained = makeMe.anObservedLaunch
    .of(own)
    .withSessionState(makeMe.aSessionState.unavailable().please())
    .please();
  const readRetainedSession: MachineReadSource["readRetainedSession"] = (
    asked,
  ) =>
    Promise.resolve(
      sessionKey(asked) === sessionKey(own.session)
        ? foundSession(retained)
        : { kind: "missing" },
    );
  await mountSessions(
    makeMe.aMachineAnswer
      .observing(sessionListing(retained))
      .observingUnavailable(
        followUp(followTitle, minutesAgo(10), { bound: true }),
      )
      .please(),
    { ...catalogs({ "open-dough": [source] }), readRetainedSession },
  );

  await expect.poll(() => heldSessions(source.title).all()).toHaveLength(2);
  // The open Sessions sidebar leaves Recently done beyond the Board's room.
  await page.getByRole("button", { name: /^Sessions/ }).click();
  const card = doneCard(source.title);
  const nested = card.getByRole("article", {
    name: standaloneName(followTitle),
  });
  await expect.element(nested).toBeVisible();
  await card
    .getByRole("heading", { name: source.title, exact: true })
    .first()
    .click();
  await expect
    .poll(() => card.element().classList.contains("story-card-selected"))
    .toBe(true);
  await expect
    .element(
      card
        .getByRole("group", { name: "Story actions" })
        .getByRole("button", { name: /^Follow up/ }),
    )
    .not.toBeInTheDocument();
  const launcher = selectedStoryAction("Follow up");
  await launcher.click();
  const dialog = page.getByRole("dialog");
  const context = dialog.getByRole("list", { name: "Follow-up context" });
  await expect.element(context).toBeVisible();
  const items = context
    .getByRole("listitem")
    .all()
    .map((item) => item.element().textContent);
  expect(items[0]).toMatch(/^Completed: /);
  expect(items.slice(1)).toEqual([
    `Status: Done. Its seed and plan may have been removed; its records remain in the project's history under ${source.identity}.`,
  ]);

  const chooser = dialog.getByRole("group", { name: "Attach sessions" });
  const choiceName = `${source.title} · Claude Code · ${own.session.sessionId}`;
  const choice = chooser.getByRole("checkbox", {
    name: choiceName,
    exact: true,
  });
  await expect.element(choice).toBeVisible();
  expect(chooser.getByRole("checkbox").all()).toHaveLength(1);
  await expect.element(choice).not.toBeChecked();
  await chooser.getByText(`Details for ${choiceName}`, { exact: true }).click();
  await expect.element(chooser.getByRole("definition").first()).toBeVisible();
  expect(
    chooser
      .getByRole("term")
      .all()
      .map((term) => [
        term.element().textContent,
        term.element().nextElementSibling?.textContent,
      ]),
  ).toEqual([
    ["Workflow", "Execution"],
    ["Story", source.identity],
    ["Original request", "No request text was given."],
    ["Final report", "No final report was submitted."],
  ]);
  await expect.element(choice).not.toBeChecked();

  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.element(launcher).toHaveFocus();
  await expect.element(nested).toBeVisible();
});

test("a follow-up published from another machine while its kept counterpart is Done here shows one entry, on its source card", async () => {
  await mountKeptCounterpart();

  await expect
    .element(heldSessions(source.title))
    .toHaveAccessibleName(standaloneName("Counterpart here"));
  expect(topLevelEntries()).toHaveLength(1);
  expect(
    doneCard(source.title)
      .getByRole("list", { name: "Published sessions" })
      .query(),
  ).toBeNull();
  await expect
    .element(
      heldSessions(source.title).getByRole("button", {
        name: "Review session changes",
      }),
    )
    .toBeVisible();
});
