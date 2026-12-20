// Labels for a Cursor screen the runner still holds.
import type { CursorHeldLabel } from "../../../src/cursorHeldLabel.ts";

// A screen is working only while the live stop hint is in its current
// status region, or on the current composer line when a footer of task,
// model, path, and branch sits below that line and pushes it out of the
// bottom window. Prose such as `Working` or `Running` also appears in
// viewport history on a finished screen (slice 1 of plan 324 observed a
// finished screen pinned to working by a history line), so those words
// never prove work on their own. An earlier composer line in history is
// not the current one.
const workingMarker = "ctrl+c to stop";
const statusRegionLines = 6;

// Cursor's empty composer. Older builds say "Add a follow-up". A later
// build says "Plan, search, build anything". The current Grok Build
// composer is a `❯` row inside the prompt box, above the model footer.
// Any of these is ready for the launch instruction. A hidden cursor does
// not withhold it. A `❯` in scrollback, or one mentioned in prose, is not
// the current composer.
const composerPrompts = [
  "Add a follow-up",
  "Plan, search, build anything",
] as const;

// A clarifying-question screen, by the structural shape slice 1 of plan 324
// proved natively: a `Question N of M` line and the selection footer. The
// literal words `Clarifying Questions` never appear on the native screen.
export function showsCursorWaitingQuestion(screen: string): boolean {
  const flattened = screen.replace(/\s+/gu, " ");
  return (
    /Question \d+ of \d+/u.test(flattened) &&
    flattened.includes("Space select · Enter next/submit")
  );
}

// The question text on that screen: its numbered question lines, without
// any box border. Nothing when the screen is not a proved question screen
// or carries no numbered question line.
export function cursorWaitingQuestion(screen: string): string | undefined {
  if (!showsCursorWaitingQuestion(screen)) return undefined;
  const questions = screen
    .split(/\r?\n/u)
    .map((line) =>
      /^\s*[│|]?\s*(\d+\.\s+.+?)\s*$/u
        .exec(line)?.[1]
        ?.replace(/[\s│|]+$/u, ""),
    )
    .filter((line) => line !== undefined);
  return questions.length === 0 ? undefined : questions.join(" ");
}

// Follow-up line present (launch may type). A working paint still includes
// that line under `ctrl+c to stop`. A question screen is never the composer.
export function showsFollowUpLine(screen: string): boolean {
  return (
    (composerPrompts.some((prompt) => screen.includes(prompt)) ||
      currentArrowComposer(nonemptyLines(screen)) !== undefined) &&
    !showsCursorWaitingQuestion(screen)
  );
}

// Idle composer only. Recovery types a continuation only on this screen, not
// while the agent is working or asking a clarifying question.
export function showsCursorComposer(screen: string): boolean {
  return showsFollowUpLine(screen) && !showsWorkingScreen(screen);
}

function nonemptyLines(screen: string): string[] {
  return screen
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

function carriesComposerPrompt(text: string): boolean {
  return composerPrompts.some((prompt) => text.includes(`→ ${prompt}`));
}

// The prompt row of the boxed composer. The glyph is the only input on the
// row; a live stop hint may share that row. Box borders stay.
function isArrowComposerLine(line: string): boolean {
  if (!/^[│|]/u.test(line)) return false;
  const content = line
    .replace(/[│|]/gu, " ")
    .split(workingMarker)
    .join(" ")
    .trim();
  return content === "❯";
}

// Chrome that can sit under the current boxed composer: its model footer,
// the mode hint, and a stop hint on its own line. Transcript after the box
// means the box has scrolled away.
function isArrowTrailingChrome(line: string): boolean {
  return line.startsWith("Shift+Tab") || line === workingMarker;
}

function isArrowChrome(line: string): boolean {
  return /^[╭╰].*[╮╯]$/u.test(line) || isArrowTrailingChrome(line);
}

function boxInterior(line: string): string {
  return line
    .replace(/^[│|]\s?/u, "")
    .replace(/\s?[│|]$/u, "")
    .replace(/^❯\s?/u, "")
    .trim();
}

// Text inside the current boxed composer. A box left above later transcript
// is not current, and the model footer under the box is not the draft.
export function arrowComposerDraft(screen: string): string {
  const lines = nonemptyLines(screen);
  let end = -1;
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    if (/^╰.*╯$/u.test(lines[index] ?? "")) {
      end = index;
      break;
    }
  }
  if (end < 0 || !lines.slice(end + 1).every(isArrowTrailingChrome)) return "";
  let start = -1;
  for (let index = end - 1; index >= 0; index -= 1) {
    if (/^╭.*╮$/u.test(lines[index] ?? "")) {
      start = index;
      break;
    }
  }
  if (start < 0) return "";
  const interior = lines.slice(start + 1, end);
  if (!interior.some((line) => line.includes("❯"))) return "";
  return interior
    .map(boxInterior)
    .filter((line) => line !== "")
    .join("\n");
}

function currentArrowComposer(lines: readonly string[]): string | undefined {
  let index = -1;
  for (let cursor = 0; cursor < lines.length; cursor += 1) {
    if (isArrowComposerLine(lines[cursor] ?? "")) index = cursor;
  }
  if (index < 0) return undefined;
  const trailing = lines.slice(index + 1);
  if (!trailing.every(isArrowChrome)) return undefined;
  return lines[index];
}

function currentComposerLine(lines: readonly string[]): string | undefined {
  // A current boxed composer is the bottom of the screen, so it is newer
  // than any `→` prompt still visible above it.
  const arrow = currentArrowComposer(lines);
  if (arrow !== undefined) return arrow;
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index];
    if (line !== undefined && carriesComposerPrompt(line)) return line;
  }
  return undefined;
}

function showsStopHint(line: string): boolean {
  return line.includes(workingMarker);
}

function showsWorkingScreen(screen: string): boolean {
  const lines = nonemptyLines(screen);
  const composerLine = currentComposerLine(lines);
  return (
    lines.slice(-statusRegionLines).some(showsStopHint) ||
    (composerLine !== undefined && showsStopHint(composerLine))
  );
}

function showsFollowUpPrompt(screen: string): boolean {
  return (
    showsCursorComposer(screen) &&
    (carriesComposerPrompt(screen) ||
      currentArrowComposer(nonemptyLines(screen)) !== undefined)
  );
}

// The list's three labels are this same screen, not a separate catalog of
// Cursor wording. The ordinary follow-up prompt is "at the follow-up prompt".
// A working screen is "working". Any other screen still held, including a
// question or a trust prompt, is "waiting for an answer".
export function cursorSessionLabel(screen: string): CursorHeldLabel {
  if (showsFollowUpPrompt(screen)) return "at the follow-up prompt";
  if (showsWorkingScreen(screen)) return "working";
  return "waiting for an answer";
}
