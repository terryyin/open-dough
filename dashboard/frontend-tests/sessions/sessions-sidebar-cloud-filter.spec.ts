import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import type { SessionServices } from "../../src/sessionServices.ts";
import { unmeasuredHostSessions } from "../intent/intent-ci-page-mount.ts";
import {
  adHocSessions,
  machineReader,
  mountSessions,
} from "./recently-done-sidebar-mount-page.ts";
import { terminal } from "./session-terminal-page.ts";
import { terminalSocket } from "./session-terminal-socket.ts";
import { present } from "./sessions-sidebar-page.ts";

const cloudOnly = page.getByRole("checkbox", { name: "Cloud only" });
const sessions = page.getByRole("button", { name: "Sessions", exact: true });
const graphBuild = page.getByRole("button", {
  name: "Running GraphBuild sessions",
});
const openBody = () =>
  present(document.querySelector(".sessions-sidebar-sessions"), "open list");
const openList = () => page.elementLocator(openBody());

const titles = () =>
  openList()
    .getByRole("heading")
    .elements()
    .map((heading) => heading.textContent);

function cloudStored(title: string, source: string, series: number) {
  const key = title.toLowerCase().replaceAll(" ", "-");
  return makeMe.aLaunchRecord
    .executing({ identity: `SEED-901#${key}`, title, source })
    .inCodexSession({ sessionId: key, location: "cloud" })
    .launchedAt(minutesAgo(series));
}

test("Cloud only keeps cross-project open launches, counts the visible set, and clears back to the machine view", async () => {
  const refinement = makeMe.aLaunchRecord
    .refining({ identity: "SEED-901#remote-plan", title: "Remote plan" })
    .inCodexSession({ sessionId: "remote-plan", location: "cloud" })
    .launchedAt(minutesAgo(3))
    .please();
  const execution = cloudStored("Remote work", "doughnut", 4).please();
  const working = adHocSessions("Local working", 1, false);
  const waiting = makeMe.aLaunchRecord
    .executing({ identity: "SEED-901#waiting", title: "Local waiting" })
    .inCodexSession({ sessionId: "local-waiting" })
    .launchedAt(minutesAgo(1))
    .please();
  const hosted = makeMe.aSessionState.unknown().please();
  const runnerAnswer = makeMe.aRunningCursorSessions.please();
  const shown = await mountSessions(
    makeMe.aMachineAnswer
      .observingOpen(...working)
      .observing(
        makeMe.anObservedLaunch
          .of(refinement)
          .withSessionState(hosted)
          .please(),
        makeMe.anObservedLaunch.of(execution).withSessionState(hosted).please(),
        makeMe.anObservedLaunch
          .of(waiting)
          .withSessionState(makeMe.aSessionState.loaded("waiting").please())
          .please(),
      )
      .please(),
    {
      sessions: {
        ...unmeasuredHostSessions,
        readRunningCursorSessions: () => Promise.resolve(runnerAnswer),
      },
    },
  );
  const figure = (name: string) =>
    shown.sidebar.getByRole("img", { name, exact: true });
  await expect.element(cloudOnly).not.toBeChecked();
  await expect
    .poll(titles)
    .toEqual([
      "Local waiting",
      "Local working 01",
      "Remote plan",
      "Remote work",
    ]);
  await expect.element(figure("3 active sessions")).toBeVisible();
  await expect.element(figure("1 session needs attention")).toBeVisible();
  await shown.header.click();
  await graphBuild.click();
  const divider = shown.region.getByRole("separator", {
    name: "Recently done sessions divider",
  });
  await expect.element(divider).toHaveAttribute("aria-valuemax");
  const availableWithGrok = Number(
    divider.element().getAttribute("aria-valuemax"),
  );

  await cloudOnly.click();
  await expect.element(cloudOnly).toBeChecked();
  await expect.element(cloudOnly).toHaveFocus();
  await expect.poll(titles).toEqual(["Remote plan", "Remote work"]);
  await expect.element(figure("2 active sessions")).toBeVisible();
  await expect.element(figure("0 sessions need attention")).toBeVisible();
  await expect.element(graphBuild).not.toBeInTheDocument();
  await expect
    .poll(() => Number(divider.element().getAttribute("aria-valuemax")))
    .toBeGreaterThan(availableWithGrok);

  await sessions.click();
  const banner = page.getByRole("banner");
  await expect
    .element(banner.getByRole("img", { name: "1 session working" }))
    .toBeVisible();
  await expect
    .element(banner.getByRole("img", { name: "1 session needs attention" }))
    .toBeVisible();
  await sessions.click();
  await expect.element(cloudOnly).toBeChecked();
  await cloudOnly.click();
  await expect.element(cloudOnly).not.toBeChecked();
  await expect
    .poll(titles)
    .toEqual([
      "Local waiting",
      "Local working 01",
      "Remote plan",
      "Remote work",
    ]);
  await expect.element(figure("3 active sessions")).toBeVisible();
  await expect.element(figure("1 session needs attention")).toBeVisible();
  await expect.element(graphBuild).toHaveAttribute("aria-expanded", "true");
});

test("Recently done fills its pages with cloud matches and opens the chosen older thread after scrolling", async () => {
  const cloudTitles = Array.from(
    new Array<undefined>(23).keys(),
    (index) => `Cloud done ${String(index + 1)}`,
  );
  const cloudDone = cloudTitles.map((title, index) => {
    const project = index % 2 === 0 ? "pygardon" : "doughnut";
    return cloudStored(title, project, index + 60)
      .markedDoneAt(minutesAgo(index + 30))
      .please();
  });
  const cloudOpen = Array.from(new Array<undefined>(14).keys(), (index) =>
    cloudStored(
      `Cloud open ${String(index + 1)}`,
      "open-dough",
      index + 1,
    ).please(),
  );
  const localDone = adHocSessions("Local done", 21, true);
  const openTerminal = vi.fn<SessionServices["openTerminal"]>(
    () => terminalSocket("Attached to the chosen cloud thread").socket,
  );
  const shown = await mountSessions(
    makeMe.aMachineAnswer
      .observingUnavailable(...cloudDone, ...localDone)
      .observingOpen(...cloudOpen)
      .please(),
    { sessions: { ...unmeasuredHostSessions, openTerminal } },
  );
  await shown.header.click();
  await expect
    .poll(shown.titles)
    .toEqual(
      Array.from(
        new Array<undefined>(20).keys(),
        (index) => `Local done ${String(index + 1).padStart(2, "0")}`,
      ),
    );

  await cloudOnly.click();
  await expect.poll(shown.titles).toEqual(cloudTitles.slice(0, 20));
  const body = openBody();
  expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
  body.scrollTop = 48;
  expect(body.scrollTop).toBe(48);
  await expect.poll(shown.titlesRevealingThrough(23)).toEqual(cloudTitles);
  expect(body.scrollTop).toBe(48);

  await shown.open("Cloud done 23").click();
  await expect.element(terminal).toBeVisible();
  expect(openTerminal).toHaveBeenCalledTimes(1);
  const opened = openTerminal.mock.calls[0]?.[0];
  expect(opened?.request.source).toBe("pygardon");
  expect(opened?.session).toMatchObject({
    host: "codex",
    location: "cloud",
    sessionId: "cloud-done-23",
  });
});

test("a cloud filter reads pending sessions before reporting no matching open or retained runs", async () => {
  const machine = machineReader(
    makeMe.aMachineAnswer
      .observingOpen(...adHocSessions("Local open", 1, false))
      .observingUnavailable(...adHocSessions("Local done", 1, true))
      .please(),
  );
  const release = machine.hold();
  const shown = await mountSessions(machine, { awaitSessionsRead: false });
  await shown.header.click();
  await userEvent.click(cloudOnly);
  await expect.element(openList().getByText("Reading sessions…")).toBeVisible();
  await expect
    .element(shown.region.getByText("Reading sessions…"))
    .toBeVisible();
  const active = shown.sidebar.getByRole("img", { name: "0 active sessions" });
  await expect.element(active).not.toBeInTheDocument();

  release();
  await expect
    .element(openList().getByText("No open cloud sessions."))
    .toBeVisible();
  await expect
    .element(
      shown.region.getByText("No cloud sessions marked done are listed."),
    )
    .toBeVisible();
  await expect.element(active).toBeVisible();
  await expect.element(cloudOnly).toHaveFocus();
  await userEvent.keyboard(" ");
  await expect.poll(titles).toEqual(["Local open 01"]);
  await expect.poll(shown.titles).toEqual(["Local done 01"]);
});
