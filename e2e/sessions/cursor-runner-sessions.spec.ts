// Running GraphBuild sessions opens from the Sessions sidebar without a terminal.
// Choosing a listed row opens that same client. An absent/unreachable runner
// lists nothing and starts no agent. A later answer's label and membership
// reaching the expanded list is in ./cursor-runner-sessions-quiet-rate.spec.ts.
// Bounded slow-answer demand and synthetic feedback UI live in
// dashboard/frontend-tests/sessions/cursor-runner-sessions-ui.spec.ts.
import { hostName } from "../../dashboard/src/sessionCapabilities.ts";
import {
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import { openRunningList } from "../../dashboard/test-support/runningCursorList.ts";
import {
  terminalPanel,
  terminalScreenParts,
} from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  holdSession,
  instruction,
  showPageWithTaken,
  withRunningCursor,
} from "../../dashboard/test-support/runningCursorSessionsPage.ts";
import {
  expect,
  test as cursorTest,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { occupyRunner } from "../../dashboard/test-support/support/cursorRunnerJourney.ts";
import { keyboardWithin } from "../../dashboard/test-support/pageShortcutsPage.ts";
import { stopCursorRunner } from "../../dashboard/server/hosts/cursor/runnerClient.ts";

type Screen = "working" | "waiting" | "trust";

function withScreen(screen: Screen) {
  return withRunningCursor({ screen });
}

const held = [
  {
    screen: "working" as const,
    label: "working",
    terminal: "ctrl+c to stop",
  },
  {
    screen: "waiting" as const,
    label: "waiting for an answer",
    terminal: "Which color do you prefer, Red or Blue?",
  },
  {
    screen: "trust" as const,
    label: "waiting for an answer",
    terminal: "Do you trust this workspace?",
  },
];

for (const { screen, label, terminal } of held) {
  const test = withScreen(screen);
  test(`a ${screen} screen is listed as ${label}, and choosing it opens that client`, async ({
    page,
    dashboard,
    origin,
    cursor,
  }) => {
    const pid = await holdSession(dashboard, cursor);
    await showPageWithTaken(page, origin);
    const shownTerminal = terminalPanel(page);
    await expect(shownTerminal).toHaveCount(0);
    const { sidebar, region, header, entries, heldRows } =
      await openRunningList(page);
    await expect(shownTerminal).toHaveCount(0);
    await expect(region).toContainText(
      `The ${hostName("cursor")} runner is running.`,
    );
    const row = heldRows(/Open Dough/);
    await expect(row).toContainText("Ad hoc");
    await expect(row).toContainText(label);
    await expect(shownTerminal).toHaveCount(0);
    await expect(
      sidebar.getByRole("button", { name: instruction, exact: true }),
    ).toBeVisible();
    await expect(
      region.getByRole("button", { name: /stop|restart|start/i }),
    ).toHaveCount(0);
    expect(cursor.calls().map((call) => call.args)).toEqual([]);
    expect(cursor.attaches()).toHaveLength(1);

    await row.click();
    await expect(terminalScreenParts(shownTerminal).rows).toContainText(
      terminal,
    );
    if (screen === "working") {
      // A wide window keeps the sidebar open beside the opened terminal.
      expect(await keyboardWithin(shownTerminal)).toBe(true);
      await expect(sidebar).toBeVisible();
      await expect(header).toHaveAttribute("aria-expanded", "true");
      await expect(entries).toHaveCount(1);
    }
    expect(cursor.attaches()).toHaveLength(1);
    expect(cursor.attaches()[0]?.pid).toBe(pid);
    expect(cursor.calls().map((call) => call.args)).toEqual([]);
  });
}

const refused = cursorTest;

refused(
  "a runner that is not running lists nothing and starts no agent",
  async ({ page, dashboard, origin, cursor }) => {
    await holdSession(dashboard, cursor);
    await showPageWithTaken(page, origin);
    const calls = cursor.calls().length;
    const attaches = cursor.attaches().length;
    await stopCursorRunner(dashboard.home);
    const shownTerminal = terminalPanel(page);
    const { region, listed } = await openRunningList(page);
    await expect(region).toContainText(
      `The ${hostName("cursor")} runner is not running.`,
    );
    await expect(listed).toHaveCount(0);
    await expect(region.getByRole("button")).toHaveCount(1);
    await expect(shownTerminal).toHaveCount(0);
    expect(cursor.calls()).toHaveLength(calls);
    expect(cursor.attaches()).toHaveLength(attaches);
    await expect(sessionEntriesIn(parts(page).taken)).toHaveCount(1);
  },
);

refused(
  "a runner that cannot be reached lists nothing and starts no agent",
  async ({ page, dashboard, origin, cursor }) => {
    await holdSession(dashboard, cursor);
    await showPageWithTaken(page, origin);
    const calls = cursor.calls().length;
    const attaches = cursor.attaches().length;
    await stopCursorRunner(dashboard.home);
    const release = await occupyRunner(dashboard.home);
    try {
      const shownTerminal = terminalPanel(page);
      const { region, listed } = await openRunningList(page);
      await expect(region).toContainText(
        `The ${hostName("cursor")} runner cannot be reached.`,
      );
      await expect(listed).toHaveCount(0);
      await expect(region.getByRole("button")).toHaveCount(1);
      await expect(shownTerminal).toHaveCount(0);
      expect(cursor.calls()).toHaveLength(calls);
      expect(cursor.attaches()).toHaveLength(attaches);
    } finally {
      await release();
    }
  },
);
