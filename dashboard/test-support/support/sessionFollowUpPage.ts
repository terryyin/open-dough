import type { Locator, Page } from "@playwright/test";
import { parts, storyCardSessions } from "../dashboardPage.ts";
import {
  followUpComposer,
  followUpContextList,
  fileFollowUp,
  fileFollowUpDialog,
} from "./fileFollowUpPage.ts";

export function sessionFollowUpPage(page: Page) {
  const { taken, recentlyDone } = parts(page);
  const launch = fileFollowUpDialog(page);
  const { dialog } = launch;
  const composer = followUpComposer(launch);
  const card = (column: Locator, title: string) =>
    column.getByRole("article", { name: title, exact: true });
  return {
    taken: (title: string) => card(taken, title),
    done: (title: string) => card(recentlyDone, title),
    dialog,
    context: followUpContextList(dialog),
    followUp: fileFollowUp,
    submit: (instruction?: string) => composer.start(instruction),
    openedSessions: storyCardSessions,
  };
}
