// On a phone's touch screen, the selected Done story's toolbar review action
// sits like Notes: as tall and top-aligned, before and after the mark.
// The desktop's form: ./recently-done-review-toolbar-desktop.spec.ts.
import { test } from "vitest";
import { activateButton } from "../page-objects/activateButton.ts";
import { shownOnPhone } from "./recently-done-review-phone-page.ts";
import {
  expectSitsLikeNotes,
  storyA,
} from "./recently-done-review-state-mount-page.ts";

test("on a phone's touch screen the review action sits like Notes in the toolbar", async () => {
  const card = await shownOnPhone(storyA);
  await card.activate();
  await expectSitsLikeNotes(card, card.markAsReviewed);
  await activateButton(card.markAsReviewed);
  await expectSitsLikeNotes(card, card.reviewedButton);
});
