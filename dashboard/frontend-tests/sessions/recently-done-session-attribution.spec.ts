// Each completed session names its own agent, human developer, AI tool and
// workflow, while a Recently done story card names none at story level; a
// fact never recorded is omitted, and a collapsed Done history reads no
// session credit.
import { createElement, type ReactNode } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { agentIdentity } from "../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import { renderAgentProfile } from "../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { LaunchWithState } from "../../src/agentLaunch.ts";
import { DoneStoryCard } from "../../src/DoneStoryCard.tsx";
import { PageReadsOnPage, type PageReads } from "../../src/pageReads.tsx";
import { SessionsOnPage } from "../../src/pageSessions.ts";
import { ProjectsOnPage } from "../../src/projectList.tsx";
import { publishedSessionRecordSchema } from "../../src/publishedSessionRecord.ts";
import type { PublishedSource } from "../../src/publishedSource.ts";
import { StoryCardDoneSessions } from "../../src/StoryCardDoneSessions.tsx";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { pageReadsSupplying } from "../../test-support/component-mount/unreadPageReads.ts";
import { adHocLaunches } from "../launches/ad-hoc-launch-page.ts";
import { inertPageSessions } from "./inert-page-sessions.ts";
import { doneDisclosure } from "./story-card-done-disclosure-page.ts";

const story = { identity: "SEED-459#credited-sessions", title: "Credit" };
const source: PublishedSource = {
  id: "open-dough",
  label: "Open Dough",
  repository: "terryyin/open-dough",
  ref: "main",
  backlogPath: ".planning/PRODUCT-BACKLOG.md",
};
const developer = "Grace Hopper";
const mihiro = { ...agentIdentity("Mihiro"), name: "Mihiro" };
const yui = { ...agentIdentity("Yui"), name: "Yui" };
const refinedAt = "a".repeat(40);
const executedAt = "b".repeat(40);

// Each revision's one allocation, and every credit read asked of it.
function allocationReads(asked: string[]): PageReads["observation"] {
  const allocated = (revision: string) =>
    revision === refinedAt
      ? {
          agent: mihiro,
          activity: "preparation" as const,
          host: "claude" as const,
        }
      : { agent: yui, activity: "execution" as const, host: "codex" as const };
  return {
    ...pageReadsSupplying({}).observation,
    readProfiles: (...[, revision]) => {
      asked.push(`profiles@${revision}`);
      const { agent, activity, host } = allocated(revision);
      return Promise.resolve({
        profiles: [
          {
            path: `.planning/${agent.path}`,
            text: renderAgentProfile({
              name: agent.name,
              identity: story.identity,
              activity,
              host,
              model: "a-model",
              ...(activity === "execution"
                ? { mode: "trunk", branch: "origin/main" }
                : {}),
            }),
          },
        ],
        settings: undefined,
      });
    },
    readProfileAddition: (...[, path, revision]) => {
      asked.push(`${path}@${revision}`);
      return Promise.resolve({
        commit: "c".repeat(40),
        committerName: developer,
        committedAt: "2026-01-01T00:00:00.000Z",
        login: null,
      });
    },
  };
}

const done = (launch: ReturnType<typeof makeMe.aLaunchRecord.please>) =>
  makeMe.anObservedLaunch
    .of(launch)
    .withSessionState(makeMe.aSessionState.retained("working").please())
    .please();

const refined = done(
  makeMe.aLaunchRecord
    .refining(story)
    .inClaudeSession({ sessionId: "refined" })
    .onStoryBranch({
      workspace: "/work/open-dough/.worktrees/refined",
      branch: "claude/refined",
      agent: mihiro.agent,
      publishedSha: refinedAt,
    })
    .markedDoneAt("2026-11-16T10:00:00.000Z")
    .please(),
);
const executed = done(
  makeMe.aLaunchRecord
    .executing(story)
    .inCodexSession({ sessionId: "executed" })
    .onStoryBranch({
      workspace: "/work/open-dough/.worktrees/executed",
      branch: "codex/executed",
      agent: yui.agent,
      publishedSha: executedAt,
    })
    .markedDoneAt("2026-11-16T11:00:00.000Z")
    .please(),
);

const cardFacts = {
  project: "Open Dough",
  sourceId: source.id,
  launches: adHocLaunches(),
};

async function mountReading(asked: string[], card: ReactNode) {
  await mountComponent(
    createElement(PageReadsOnPage, {
      reads: pageReadsSupplying({ observation: allocationReads(asked) }),
      children: createElement(ProjectsOnPage, {
        projects: [source],
        replaceProjects: () => undefined,
        children: createElement(SessionsOnPage, {
          value: inertPageSessions,
          children: card,
        }),
      }),
    }),
  );
}

const doneStoryCard = (
  sessions: readonly LaunchWithState[],
  publishedOnly: Parameters<typeof DoneStoryCard>[0]["publishedOnly"] = [],
) =>
  createElement(DoneStoryCard, {
    identity: story.identity,
    completedAt: "2026-11-16T12:00:00.000Z",
    story: {
      ...story,
      completedAt: "2026-11-16T12:00:00.000Z",
      developer,
      agent: yui.agent,
    },
    said: undefined,
    sessions,
    followUps: [],
    awaitsSessions: false,
    selected: false,
    onSelect: () => undefined,
    publishedOf: () => undefined,
    publishedOnly,
    ...cardFacts,
  });

const sessionCard = (name: string) => page.getByRole("article", { name });

test("a story refined by one agent and executed by another credits each session, not the story", async () => {
  await mountReading([], doneStoryCard([refined, executed]));
  const refinement = sessionCard("Refinement session");
  const execution = sessionCard("Execution session");
  await expect
    .element(refinement.getByText(developer, { exact: true }))
    .toBeVisible();
  await expect
    .element(execution.getByText(developer, { exact: true }))
    .toBeVisible();
  expect(refinement.element().textContent).toContain("Refinement");
  expect(refinement.element().textContent).toContain(mihiro.agent);
  expect(refinement.element().textContent).toContain("Claude Code");
  expect(execution.element().textContent).toContain("Execution");
  expect(execution.element().textContent).toContain(yui.agent);
  expect(execution.element().textContent).toContain("Codex");
  // The story names only its sessions' credit, once per session.
  expect(page.getByText(yui.agent, { exact: true }).all()).toHaveLength(1);
  expect(page.getByText(developer, { exact: true }).all()).toHaveLength(2);
});

test("a collapsed Done history reads no session credit until it is opened", async () => {
  const asked: string[] = [];
  await mountReading(
    asked,
    createElement(StoryCardDoneSessions, {
      sessions: [refined],
      story: story.identity,
      ...cardFacts,
    }),
  );
  const disclosure = await doneDisclosure().showsCollapsedCount(1);
  expect(asked).toEqual([]);
  await disclosure.toggle();
  await expect
    .element(
      sessionCard("Refinement session").getByText(developer, { exact: true }),
    )
    .toBeVisible();
  expect(asked).toContain(`profiles@${refinedAt}`);
});

test("a session whose agent and developer were never recorded names only its workflow and tool", async () => {
  const adHoc = done(
    makeMe.aLaunchRecord
      .adHoc({ title: "Open Dough session" })
      .inClaudeSession({ sessionId: "unrecorded" })
      .markedDoneAt("2026-11-16T10:00:00.000Z")
      .please(),
  );
  const published = publishedSessionRecordSchema.parse(
    makeMe.aSessionRecord
      .forExecutionOf(story.identity)
      .closedAt("2026-11-16T13:00:00.000Z")
      .please(),
  );
  await mountReading([], doneStoryCard([adHoc], [published]));
  const adHocCard = sessionCard("Ad hoc session for Open Dough session");
  await expect.element(adHocCard.getByText("Ad hoc")).toBeVisible();
  await expect.element(adHocCard.getByText("Claude Code")).toBeVisible();
  const publishedCard = page.getByRole("article", {
    name: `Published session ${published.sessionId}`,
  });
  await expect
    .element(publishedCard.getByText("Execution", { exact: true }))
    .toBeVisible();
  expect(page.getByText("Human developer unknown").all()).toHaveLength(0);
  expect(page.getByText(developer).all()).toHaveLength(0);
});
