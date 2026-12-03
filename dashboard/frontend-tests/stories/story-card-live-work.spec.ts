import { createElement } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { LaunchWithState } from "../../src/agentLaunch.ts";
import { PageFrame } from "../../src/PageFrame.tsx";
import { PageReadsOnPage } from "../../src/pageReads.tsx";
import { ProjectsOnPage } from "../../src/projectList.tsx";
import { StoryCard } from "../../src/StoryCard.tsx";
import { StoryLaunchHandoffOnPage } from "../../src/storyLaunchHandoff.tsx";
import { withClosedSessionsSidebar } from "../../test-support/component-mount/framePreferences.ts";
import { pageReadsSupplying } from "../../test-support/component-mount/unreadPageReads.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { noSessions } from "../navigation/board-mount.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { emulateMedia } from "../review/browser-session.ts";

type Workflow = "refinement" | "execution";
type Activity = "working" | "waiting";

const entry = story("Live work story", 959);

function ongoing(workflow: Workflow, activity: Activity): LaunchWithState {
  const launch = makeMe.aLaunchRecord;
  return makeMe.anObservedLaunch
    .of(
      (workflow === "refinement"
        ? launch.refining(entry)
        : launch.executing(entry)
      )
        .inClaudeSession({ sessionId: `live-${workflow}-${activity}` })
        .please(),
    )
    .withSessionState(makeMe.aSessionState.loaded(activity).please())
    .please();
}

async function mountCard(
  record: LaunchWithState,
  { taken = false, selected = false } = {},
) {
  withClosedSessionsSidebar();
  const work = taken ? boardWork([], { taken: [entry] }) : boardWork([entry]);
  const { records, hostOperations } = makeMe.aMachineAnswer
    .observing(record)
    .please();
  const launches = {
    ...noSessions,
    records,
    launched: records,
    hostOperations,
  };
  const frame = createElement(PageFrame, {
    sessions: launches,
    stories: {
      selected: work.source.id,
      shown: work.source.id,
      development: true,
      select: () => {},
      show: () => {},
      work,
    },
    children: createElement(StoryCard, {
      work,
      entry,
      priority: undefined,
      showsSliceProgress: taken,
      launches,
      doneSessions: [],
      selected,
      onSelect: () => {},
      inspected: false,
      onOpenRoster: () => {},
    }),
  });
  await mountComponent(
    createElement(PageReadsOnPage, {
      reads: pageReadsSupplying({}),
      children: createElement(ProjectsOnPage, {
        projects: [work.source],
        replaceProjects: () => {},
        children: createElement(StoryLaunchHandoffOnPage, { children: frame }),
      }),
    }),
    { viewport: { width: 1280, height: 900 } },
  );
  const card = page.getByRole("article", { name: entry.title, exact: true });
  const session = card.getByRole("article", { name: /session$/ });
  await expect.element(session).toBeVisible();
  return { card, session, style: () => getComputedStyle(card.element()) };
}

// A page token's declared value.
function token(name: string) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

// The colour a page colour token resolves to, as computed styles report it.
function tokenColour(token: string) {
  const probe = document.createElement("span");
  probe.style.color = `var(${token})`;
  document.body.append(probe);
  const colour = getComputedStyle(probe).color;
  probe.remove();
  return colour;
}

test("ongoing refinement working moves the border in the refinement color, with no Working label", async () => {
  const { card, session, style } = await mountCard(
    ongoing("refinement", "working"),
  );
  await expect.element(card).toHaveClass("story-card-working-refinement");
  expect(style().animationName).toBe("story-card-live-work");
  expect(style().getPropertyValue("--live-work").trim()).toBe(
    token("--badge-slice-planned-edge"),
  );
  expect(session.element().textContent).not.toContain("Working");
});

test("a waiting session stops the border and its entry shows Needs input", async () => {
  const { card, session, style } = await mountCard(
    ongoing("refinement", "waiting"),
  );
  await expect
    .element(session.getByText("Needs input", { exact: true }))
    .toBeVisible();
  await expect.element(card).not.toHaveClass("story-card-working");
  expect(style().animationName).toBe("none");
});

test("a selected Taken card with working execution moves in the execution color and stays selected", async () => {
  const { card, style } = await mountCard(ongoing("execution", "working"), {
    taken: true,
    selected: true,
  });
  await expect.element(card).toHaveClass("story-card-working-execution");
  expect(style().animationName).toBe("story-card-live-work");
  expect(style().getPropertyValue("--live-work").trim()).toBe(
    token("--badge-ready-edge"),
  );
  expect(style().boxShadow).toContain(tokenColour("--accent"));
  expect(style().backgroundColor).toBe(tokenColour("--accent-soft"));
});

test("reduced motion shows the workflow color without movement", async () => {
  await emulateMedia([{ name: "prefers-reduced-motion", value: "reduce" }]);
  const { card, style } = await mountCard(ongoing("execution", "working"));
  await expect.element(card).toHaveClass("story-card-working-execution");
  expect(style().animationName).toBe("none");
  expect(style().borderTopColor).toBe(tokenColour("--badge-ready-edge"));
});
