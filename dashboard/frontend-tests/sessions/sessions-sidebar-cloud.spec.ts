import { expect, test, vi } from "vitest";
import { page, userEvent, type Locator } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import type { SessionServices } from "../../src/sessionServices.ts";
import { unmeasuredHostSessions } from "../intent/intent-ci-page-mount.ts";
import { mountSessions } from "./recently-done-sidebar-mount-page.ts";
import { terminal } from "./session-terminal-page.ts";
import { terminalSocket } from "./session-terminal-socket.ts";
import { present } from "./sessions-sidebar-page.ts";

const sharedTitle = "Review the schema";
const retainedTitle = "Preserve the published schema after migration";

async function mountCloudSessions() {
  const refinement = makeMe.aLaunchRecord
    .refining({ identity: "SEED-901#refine", title: sharedTitle })
    .inCodexSession({ sessionId: "cloud-refinement", location: "cloud" })
    .launchedAt(minutesAgo(3))
    .please();
  const execution = makeMe.aLaunchRecord
    .executing({
      identity: "SEED-902#execute",
      title: sharedTitle,
      source: "doughnut",
    })
    .inCodexSession({ sessionId: "cloud-execution", location: "cloud" })
    .launchedAt(minutesAgo(4))
    .please();
  const retained = makeMe.aLaunchRecord
    .executing({
      identity: "SEED-903#retained",
      title: retainedTitle,
      source: "pygardon",
    })
    .inCodexSession({ sessionId: "cloud-retained", location: "cloud" })
    .launchedAt(minutesAgo(6))
    .markedDoneAt(minutesAgo(2))
    .please();
  const local = makeMe.aLaunchRecord
    .executing({ identity: "SEED-904#local", title: "Local execution" })
    .inCodexSession({ sessionId: "local-execution" })
    .launchedAt(minutesAgo(1))
    .please();
  const hosted = makeMe.aSessionState.unknown().please();
  const openTerminal = vi.fn<SessionServices["openTerminal"]>(
    () => terminalSocket("Attached to the saved conversation").socket,
  );
  const shown = await mountSessions(
    makeMe.aMachineAnswer
      .observingOpen(local)
      .observingUnavailable(retained)
      .observing(
        makeMe.anObservedLaunch
          .of(refinement)
          .withSessionState(hosted)
          .please(),
        makeMe.anObservedLaunch.of(execution).withSessionState(hosted).please(),
      )
      .please(),
    { sessions: { ...unmeasuredHostSessions, openTerminal } },
  );
  return { ...shown, openTerminal };
}

const contextOf = (row: Locator) =>
  row.element().querySelector(".sessions-sidebar-session-entry-cloud");

const cloudContext = (row: Locator) =>
  page.elementLocator(present(contextOf(row), "cloud context"));

test("shows the project and workflow of same-titled cloud launches beside a local Codex session", async () => {
  const shown = await mountCloudSessions();
  const rows = shown.sidebar.getByRole("listitem");
  const openDough = "Codex Cloud · Open Dough · Refinement";
  const doughnut = "Codex Cloud · Doughnut · Execution";
  const rowFor = (context: string) =>
    rows.filter({ has: page.getByText(context, { exact: true }) });
  const refinement = rowFor(openDough);
  const execution = rowFor(doughnut);
  const local = rows.filter({
    has: page.getByRole("heading", { name: "Local execution" }),
  });

  await expect
    .element(refinement.getByRole("heading", { name: sharedTitle }))
    .toBeVisible();
  await expect
    .element(execution.getByRole("heading", { name: sharedTitle }))
    .toBeVisible();
  await expect.element(cloudContext(refinement)).toHaveTextContent(openDough);
  await expect.element(cloudContext(execution)).toHaveTextContent(doughnut);
  await expect.element(cloudContext(refinement)).toBeVisible();
  await expect.element(cloudContext(execution)).toBeVisible();
  await expect
    .element(local.getByRole("button", { name: "Local execution" }))
    .toBeVisible();
  expect(contextOf(local)).toBeNull();

  const open = execution.getByRole("button", { name: sharedTitle });
  await expect.element(open).toHaveAccessibleDescription(doughnut);
  (open.element() as HTMLButtonElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(terminal).toBeVisible();
  expect(shown.openTerminal.mock.calls.map(([record]) => record)).toMatchObject(
    [
      {
        request: {
          source: "doughnut",
          identity: "SEED-902#execute",
        },
        session: {
          host: "codex",
          location: "cloud",
          sessionId: "cloud-execution",
        },
      },
    ],
  );
});

test("keeps a retained cloud launch recognizable and keyboard accessible in a narrow sidebar without its story card", async () => {
  const shown = await mountCloudSessions();
  await page.viewport(350, 800);
  await shown.header.click();
  const context = "Codex Cloud · Pygardon · Execution";
  const row = shown.region.getByRole("listitem").filter({
    has: page.getByRole("heading", { name: retainedTitle }),
  });
  await expect
    .element(row.getByRole("heading", { name: retainedTitle }))
    .toBeVisible();
  const summary = cloudContext(row);
  await expect.element(summary).toHaveTextContent(context);
  await expect.element(summary).toBeVisible();
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(350);
  const { left, right } = summary.element().getBoundingClientRect();
  const bounds = row.element().getBoundingClientRect();
  expect(left).toBeGreaterThanOrEqual(bounds.left);
  expect(right).toBeLessThanOrEqual(bounds.right);

  const open = shown.open(retainedTitle);
  await expect
    .element(open)
    .toHaveAccessibleDescription(`${retainedTitle} ${context}`);
  (shown.select(retainedTitle).element() as HTMLButtonElement).focus();
  await userEvent.tab();
  await expect.element(open).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.element(terminal).toBeVisible();
  expect(shown.openTerminal.mock.calls.map(([record]) => record)).toMatchObject(
    [
      {
        request: {
          source: "pygardon",
          identity: "SEED-903#retained",
        },
        session: {
          host: "codex",
          location: "cloud",
          sessionId: "cloud-retained",
        },
      },
    ],
  );
});
