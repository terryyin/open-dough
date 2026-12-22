// The page a Board reading mounts (`./board-mount.ts`): the frame, banner,
// action row and Board of the selected one of PROJECTS.
import type { publishBacklogOrder } from "../../src/backlogOrderClient.ts";
import { BacklogEditor } from "../../src/BacklogEditor.tsx";
import { createElement, Fragment, useState, type ReactNode } from "react";
import type { MachineSessions } from "../../src/agentLaunches.ts";
import { Board } from "../../src/Board.tsx";
import { SelectedStoryActions } from "../../src/SelectedStoryActions.tsx";
import { DashboardBanner } from "../../src/DashboardBanner.tsx";
import { PageFrame } from "../../src/PageFrame.tsx";
import { ProjectsOnPage } from "../../src/projectList.tsx";
import type { PublishedWork } from "../../src/publishedWork.ts";
import { PerspectiveScroll } from "../../src/perspectiveScroll.tsx";
import { StoryNavigationOnPage } from "../../src/storyNavigation.tsx";
import "../../src/dashboard-actions.css";

const unexpected = () => {
  throw new Error("This Board reading does not operate a session.");
};

export function ReadingBoard({
  projects,
  sessions,
  publish,
  beforeBoard,
}: {
  projects: readonly PublishedWork[];
  sessions: MachineSessions;
  publish: typeof publishBacklogOrder;
  beforeBoard: ((work: PublishedWork) => ReactNode) | undefined;
}) {
  const [selected, select] = useState(projects[0]?.source.id);
  const work =
    projects.find(({ source }) => source.id === selected) ?? projects[0];
  if (work === undefined) throw new Error("Supply work for the Board to read.");
  const sources = projects.map(({ source }) => source);
  const choose = (source: PublishedWork["source"]) => {
    select(source.id);
  };
  return createElement(ProjectsOnPage, {
    projects: sources,
    replaceProjects: unexpected,
    children: createElement(PageFrame, {
      sessions,
      stories: {
        selected: work.source.id,
        shown: work.source.id,
        select: choose,
        show: choose,
        development: true,
        work,
      },
      children: createElement(StoryNavigationOnPage, {
        value: { follow: unexpected, opening: undefined },
        children: [
          createElement(DashboardBanner, {
            key: "banner",
            source: work.source,
            onOpenSettings: unexpected,
            onSelect: choose,
          }),
          // The action row's actions for the selected story.
          createElement(
            "nav",
            {
              key: "actions",
              className: "dashboard-actions",
              "aria-label": "Dashboard actions",
            },
            createElement(SelectedStoryActions, {
              sourceId: work.source.id,
              work,
              launches: sessions,
              // The row's Review changes is not part of this mount.
              reviewChanges: () => null,
            }),
          ),
          createElement(
            PerspectiveScroll,
            { key: "board", perspective: "board" },
            createElement(BacklogEditor, {
              work,
              launches: sessions,
              publish,
              children: createElement(
                Fragment,
                null,
                beforeBoard &&
                  createElement(
                    "div",
                    { className: "page-header" },
                    beforeBoard(work),
                  ),
                createElement(
                  "main",
                  null,
                  createElement(Board, {
                    sourceId: work.source.id,
                    project: work.source.label,
                    work,
                    launches: sessions,
                    onOpenRoster: unexpected,
                  }),
                ),
              ),
            }),
          ),
        ],
      }),
    }),
  });
}
