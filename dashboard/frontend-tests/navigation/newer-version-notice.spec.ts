// The offer to refresh a page left open across a deployment, mounted alone
// with the page's own identity and the identity each check is answered with.
import { createElement, Fragment } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { NewerVersionNotice } from "../../src/NewerVersionNotice.tsx";
import { checkIntervalMs } from "../../src/revisionCheckSchedule.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { revealPage } from "../sessions/session-card-mount.ts";
import {
  later,
  letPageSettle,
  loaded,
  newerVersionNotice as notice,
  servedDeployment,
} from "./newer-version-notice-page.ts";

const latest = "c3".repeat(20);

async function mountNotice(served = servedDeployment(loaded)) {
  await mountComponent(
    createElement(
      Fragment,
      undefined,
      createElement("input", { "aria-label": "Comment" }),
      createElement(NewerVersionNotice, served.deployment),
    ),
  );
  await expect.element(comment).toBeVisible();
  return served;
}

const comment = page.getByRole("textbox", { name: "Comment" });

test("a later deployment shows the notice without moving focus or typed text", async () => {
  const served = await mountNotice();
  await userEvent.type(comment, "Half a tho");
  served.serves(later);
  await served.untilNextCheck();

  await notice.showsOnce();
  await expect.element(comment).toHaveFocus();
  await expect.element(comment).toHaveValue("Half a tho");
});

test("the notice arrives in a polite region the page already held", async () => {
  const served = await mountNotice();
  const region = page.getByRole("status");
  await expect.element(region).toBeEmptyDOMElement();
  const held = region.element();
  served.serves(later);
  await served.untilNextCheck();

  await notice.showsOnce();
  expect(notice.status.element()).toBe(held);
});

test("a page on the served deployment shows no notice", async () => {
  const served = await mountNotice();
  await served.untilNextCheck();
  await served.untilNextCheck();
  await notice.isAbsent();
});

test.each([
  { outcome: "fails", answer: new Error("The Dashboard is restarting.") },
  { outcome: "goes unanswered", answer: undefined },
])(
  "a check that $outcome shows no notice and is asked again at the pace, when a later deployment shows it",
  async ({ answer }) => {
    const served = await mountNotice();
    served.serves(answer);
    await served.untilNextCheck();
    await letPageSettle();
    await served.pass(checkIntervalMs - 1);
    expect(served.checks()).toBe(1);
    await notice.isAbsent();

    served.serves(later);
    await served.untilNextCheck();
    await notice.showsOnce();
  },
);

test("a second later deployment keeps the one notice", async () => {
  const served = await mountNotice();
  served.serves(later);
  await served.untilNextCheck();
  await notice.showsOnce();

  served.serves(latest);
  await served.pass(2 * checkIntervalMs);
  await letPageSettle();
  await notice.showsOnce();
});

test("only Refresh reloads the page", async () => {
  const served = await mountNotice();
  served.serves(later);
  await served.untilNextCheck();
  await notice.showsOnce();
  expect(served.reload).not.toHaveBeenCalled();

  await notice.refresh();
  expect(served.reload).toHaveBeenCalledOnce();
});

test("a page without an identity never asks and shows no notice", async () => {
  const served = await mountNotice(servedDeployment(undefined));
  served.serves(later);
  await letPageSettle();
  await served.pass(2 * checkIntervalMs);

  expect(served.checks()).toBe(0);
  await notice.isAbsent();
});

// Hides the page once it listens for that, lets it act on it, and returns what
// shows the page again.
async function hidePage() {
  await letPageSettle();
  const returnToPage = revealPage();
  await letPageSettle();
  return returnToPage;
}

test("a page hidden across a deployment makes no check until it is seen again, then shows the notice at once", async () => {
  const served = await mountNotice();
  const returnToPage = await hidePage();
  served.serves(later);
  await served.pass(3 * checkIntervalMs);
  expect(served.checks()).toBe(0);

  returnToPage();
  await served.hasAskedAtOnce(1);
  await notice.showsOnce();
});

test("a page seen again on the served deployment checks once, then keeps the pace", async () => {
  const served = await mountNotice();
  const returnToPage = await hidePage();
  returnToPage();
  await served.hasAskedAtOnce(1);

  await letPageSettle();
  await served.pass(checkIntervalMs - 1);
  expect(served.checks()).toBe(1);
  await served.untilNextCheck();
});

test("a check outstanding when the page is hidden shows no notice when it is answered", async () => {
  const served = await mountNotice();
  let answer: (identity: string) => void = () => undefined;
  served.serves(
    new Promise((resolve) => {
      answer = resolve;
    }),
  );
  await served.untilNextCheck();
  await hidePage();

  answer(later);
  await letPageSettle();
  await notice.isAbsent();
});
