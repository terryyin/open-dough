// On a desktop's fine pointer, a story's review leads the toolbar with Back to
// Board standing like Recent stories: as tall, top-aligned, with its icon
// above its label.
import { test } from "vitest";
import {
  expectIconAboveLabel,
  expectSitsLike,
  recentStories,
} from "../navigation/dashboard-header-reading.ts";
import { backToBoard } from "./back-to-board-page.ts";
import { openBacklogReview } from "./selected-story-review-mount.ts";

test("Back to Board sits like Recent stories in the toolbar", async () => {
  await openBacklogReview();
  await expectSitsLike(backToBoard, recentStories);
  expectIconAboveLabel(backToBoard);
});
