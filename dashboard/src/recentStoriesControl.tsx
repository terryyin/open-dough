// The Recent stories action (`./recentStories.ts` shapes its list) shows
// selection with a crosshair and offers the whole project or a recent story.
// A story is revealed in the current perspective:
// Development via the story-reference journey and Intent at the story heading.

import { useContext, useEffect, useId, useRef, useState } from "react";
import { Crosshair } from "lucide-react";
import { FrameTooltip, Icon } from "./Icon.tsx";
import type { DashboardPerspective } from "./dashboardRouteUrl.ts";
import { useIntentStoryTitle } from "./intentStoryTitle.tsx";
import { useClearProjectIntentSelection } from "./intentWorkspaceSelection.ts";
import { useChooseProjectCi } from "./pageIntentMode.tsx";
import { storyShown } from "./pageEntries.ts";
import { keepInView, startIsReadable } from "./pageMovement.ts";
import { useVisibleProjects } from "./projectList.tsx";
import { RecentStoriesChoices } from "./RecentStoriesChoices.tsx";
import {
  sameSelectedStory,
  StorySelectionOnPage,
  useRecentStories,
  useSelectedStory,
  type SelectedStory,
} from "./pageStorySelection.tsx";
import type { PublishedSource } from "./publishedSource.ts";
import { intentStoryHeading } from "./storyCardFocus.ts";
import { StoryNavigationOnPage } from "./storyNavigation.tsx";
import { storyReferenceChoices } from "./StoryReferenceNotice.tsx";
import "./recent-stories.css";

function recentStoriesLabel(selected: SelectedStory | undefined): string {
  return selected === undefined
    ? "Recent stories, no story selected"
    : `Recent stories, ${selected.identity} selected`;
}

export function RecentStories({
  perspective,
  project,
  onSelectProject,
}: {
  readonly perspective: DashboardPerspective;
  readonly project: string;
  readonly onSelectProject: (next: PublishedSource) => void;
}) {
  const selected = useSelectedStory();
  const intentTitle = useIntentStoryTitle(
    selected?.project === project ? selected : undefined,
  );
  const intentScope =
    perspective === "intent" ? (intentTitle ?? "Whole project") : undefined;
  const clearProjectPath = useClearProjectIntentSelection();
  const chooseProjectCi = useChooseProjectCi(project);
  const recent = useRecentStories();
  const selection = useContext(StorySelectionOnPage);
  const navigation = useContext(StoryNavigationOnPage);
  const projects = useVisibleProjects();
  const choicesId = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const label =
    intentScope === undefined
      ? recentStoriesLabel(selected)
      : `Recent stories, ${intentScope}`;

  const focusButton = () => button.current?.focus({ preventScroll: true });
  const dismiss = () => {
    setOpen(false);
    focusButton();
  };

  const revealInIntent = (entry: SelectedStory, chosen = false) => {
    const sameProject = entry.project === project;
    if (!sameProject || chosen) {
      const destination = projects.find((shown) => shown.id === entry.project);
      if (destination === undefined && !sameProject) return false;
      if (destination !== undefined) onSelectProject(destination);
    }
    requestAnimationFrame(() => {
      const heading = intentStoryHeading(entry);
      if (heading !== undefined) keepInView(heading);
    });
    return true;
  };

  const choose = (entry: SelectedStory) => {
    selection?.select(entry);
    if (perspective === "intent") {
      revealInIntent(entry, true);
    } else {
      navigation?.follow(entry);
    }
    dismiss();
  };

  const revealSelected = (entry: SelectedStory) => {
    if (perspective === "intent") {
      const heading = intentStoryHeading(entry);
      return (
        (entry.project !== project ||
          (heading !== undefined && !startIsReadable(heading))) &&
        revealInIntent(entry)
      );
    }
    const card = entry.project === project ? storyShown(entry.identity) : null;
    if (
      navigation === undefined ||
      (card !== null && startIsReadable(card)) ||
      sameSelectedStory(navigation.unavailable, entry)
    ) {
      return false;
    }
    navigation.follow(entry);
    return true;
  };

  const onButtonClick = () => {
    if (open) {
      dismiss();
      return;
    }
    if (selected !== undefined && revealSelected(selected)) return;
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node) || root.current?.contains(target)) return;
      setOpen(false);
      // Wait out the pointer's default focus without overriding an action's
      // own focus handoff, such as a launcher opening a dialog.
      requestAnimationFrame(() => {
        const active = document.activeElement;
        if (active === document.body || active?.contains(target)) focusButton();
      });
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  return (
    <div
      className="tooltip-control tooltip-start dashboard-action recent-stories-control"
      ref={root}
      {...storyReferenceChoices}
    >
      <button
        type="button"
        ref={button}
        className={
          selected === undefined ? "frame-button" : "frame-button is-selected"
        }
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? choicesId : undefined}
        onClick={onButtonClick}
      >
        <Icon icon={Crosshair} />
        <span className="dashboard-action-label" aria-hidden="true">
          Recent stories
          {intentScope !== undefined && intentTitle === undefined && (
            <span className="recent-stories-scope">{intentScope}</span>
          )}
        </span>
      </button>
      <FrameTooltip>{label}</FrameTooltip>
      {open ? (
        <RecentStoriesChoices
          id={choicesId}
          selected={selected}
          recent={recent}
          projects={projects}
          chooseStory={choose}
          chooseProject={() => {
            if (perspective === "intent") {
              chooseProjectCi();
              clearProjectPath?.();
            }
            selection?.clear();
            dismiss();
          }}
        />
      ) : null}
    </div>
  );
}
