// Opens Story A in Intent from a published origin.

import type { Page } from "@playwright/test";
import { publishCommittedOrigin } from "../committedOrigin.ts";
import { selectDoneStoryInIntent } from "./selectDoneStoryInIntent.ts";
import type { StartOrigin } from "./startOrigin.ts";

// The completed story's test changes as Review changes names each file's
// control.
export const completedChanges = {
  modified: "Modified dashboard/tests/a.spec.ts",
  added: "Added dashboard/tests/boundary/b.spec.ts",
  deleted: "Deleted dashboard/tests/gone.spec.ts",
} as const;

export async function selectCompletedStoryInIntent(
  page: Page,
  origin: Pick<StartOrigin, "origin">,
  published: string,
) {
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: published,
    repository: "terryyin/open-dough",
    follows: true,
  });
  return selectDoneStoryInIntent(page);
}
