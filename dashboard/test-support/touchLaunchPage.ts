// The devices touch journeys take, and how a finger edits a launch draft. A
// touch journey uses one device unless the other reaches an asserted CSS
// branch or arrangement the first does not.

import type { Locator } from "@playwright/test";
import { tapWhereShown } from "./pageLayout.ts";

export const phoneLaunchTouchViewport = {
  name: "phone",
  portrait: { width: 390, height: 844 },
  landscape: { width: 844, height: 390 },
};

export const tabletLaunchTouchViewport = {
  name: "tablet",
  portrait: { width: 768, height: 1024 },
  landscape: { width: 1024, height: 768 },
};

export const launchTouchViewports = [
  phoneLaunchTouchViewport,
  tabletLaunchTouchViewport,
];

// A touch chooses the caret. Enter and typed text must preserve the draft on
// both sides of that actual selection, including a selected range.
export async function typeInstructionLine(
  instruction: Locator,
  draft: string,
  line: string,
): Promise<string> {
  const caret = await instruction.evaluate((field: HTMLTextAreaElement) => ({
    start: field.selectionStart,
    end: field.selectionEnd,
  }));
  await instruction.press("Enter");
  await instruction.pressSequentially(line);
  return `${draft.slice(0, caret.start)}\n${line}${draft.slice(caret.end)}`;
}

// A finger chooses a session choice by tapping its label where it shows.
export async function tapChoice(choice: Locator) {
  const label = choice.locator("xpath=ancestor::label");
  await label.scrollIntoViewIfNeeded();
  await tapWhereShown(label);
}
