// A multiline launch left in Grok Build's boxed composer is submitted once.
import { expect, test } from "vitest";
import { LaunchInstruction } from "../../server/launchInstruction.ts";
import { showsCursorComposer } from "../../server/hosts/cursor/idleScreen.ts";

const continuation = [
  "Continue the recorded Execution from this launch.",
  "Worktree: /tmp/clipboard-worktree.",
  "Continue from this worktree's committed and uncommitted state without opening another assignment.",
].join("\n");

const arrowIdle = [
  "Switched to Grok 4.7 (xhigh effort)",
  "╭───────────────────────────────────╮",
  "│ ❯                                 │",
  "╰── Grok 4.7 (xhigh) · auto-review ─╯",
  "Shift+Tab:mode              [unified]",
];

function arrowScreen(rows: readonly string[]): string {
  return `\u001b[?25l\u001b[2J\u001b[H${rows.join("\r\n")}\r\n`;
}

function recoveryInstruction(text: string) {
  const observed = { typed: [] as string[], confirmed: 0 };
  const instruction = new LaunchInstruction(
    {
      instruction: text,
      ready: showsCursorComposer,
      onEntered: () => {
        observed.confirmed += 1;
        return Promise.resolve();
      },
    },
    { cols: 80, rows: 24 },
    {
      tracked: () => true,
      writeInstruction: (data) => {
        observed.typed.push(data);
        return true;
      },
    },
  );
  return { instruction, observed };
}

test("a multiline instruction left in the arrow composer is submitted once", async () => {
  const { instruction, observed } = recoveryInstruction(continuation);
  const draft = arrowScreen([
    "Switched to Grok 4.7 (xhigh effort)",
    "╭───────────────────────────────────╮",
    "│ ❯                                 │",
    "│ without opening another assignment.│",
    "╰── Grok 4.7 (xhigh) · auto-review ─╯",
    "Shift+Tab:mode              [unified]",
  ]);
  try {
    await instruction.write(arrowScreen(arrowIdle));
    expect(observed).toEqual({ typed: [continuation], confirmed: 0 });
    await instruction.write(draft);
    expect(observed).toEqual({ typed: [continuation, "\r"], confirmed: 1 });
    await instruction.write(draft);
    expect(observed).toEqual({ typed: [continuation, "\r"], confirmed: 1 });
  } finally {
    instruction.dispose();
  }
});

test("a Grok Build paste chip in the arrow composer is submitted once", async () => {
  const { instruction, observed } = recoveryInstruction(continuation);
  const chip = arrowScreen([
    "Switched to Grok 4.7 (xhigh effort)",
    "╭───────────────────────────────────╮",
    "│ ❯ Pasted: 3 lines                 │",
    "╰── Grok 4.7 (xhigh) · auto-review ─╯",
    "Shift+Tab:mode              [unified]",
  ]);
  try {
    await instruction.write(arrowScreen(arrowIdle));
    expect(observed).toEqual({ typed: [continuation], confirmed: 0 });
    await instruction.write(chip);
    expect(observed).toEqual({ typed: [continuation, "\r"], confirmed: 1 });
    await instruction.write(chip);
    expect(observed).toEqual({ typed: [continuation, "\r"], confirmed: 1 });
  } finally {
    instruction.dispose();
  }
});

test("a path outside the arrow composer does not submit the unsent instruction", async () => {
  const text = [
    "Continue the recorded Execution from this launch.",
    "Worktree: /Users/terryyin/git/open-dough/.worktrees/keep-ci-wall-time-history-readable-across-dashbo",
    "Continue from this worktree's committed and uncommitted state without opening another assignment.",
  ].join("\n");
  const { instruction, observed } = recoveryInstruction(text);
  const outside = arrowScreen([
    "~/git/open-dough/.worktrees/keep-ci-wall-time-history-readable-across-dashbo",
    ...arrowIdle,
  ]);
  try {
    await instruction.write(arrowScreen(arrowIdle));
    expect(observed).toEqual({ typed: [text], confirmed: 0 });
    await instruction.write(outside);
    expect(observed).toEqual({ typed: [text], confirmed: 0 });
  } finally {
    instruction.dispose();
  }
});
