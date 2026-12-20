// After successful startup, further PTY chunks must not keep launch readiness evaluating.
import { expect, test } from "vitest";
import { LaunchInstruction } from "../../server/launchInstruction.ts";
import { showsCursorComposer } from "../../server/hosts/cursor/idleScreen.ts";

const idleComposer = "\u001b[?25l→ Plan, search, build anything\r\n";

test("after first-screen instruction entry, further chunks do not evaluate launch readiness", async () => {
  let readinessChecks = 0;
  const observed = { typed: [] as string[], confirmed: 0 };
  const instruction = new LaunchInstruction(
    {
      instruction: "Continue the recorded session.",
      ready: (text) => {
        readinessChecks += 1;
        return showsCursorComposer(text);
      },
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
  try {
    await instruction.write(idleComposer);
    await instruction.firstScreen;
    expect(observed.typed).toEqual(["Continue the recorded session.\r"]);
    expect(observed.confirmed).toBe(1);
    const afterEntry = readinessChecks;
    expect(afterEntry).toBeGreaterThan(0);

    for (let i = 0; i < 512; i += 1) {
      await instruction.write(`post-startup chunk ${i}\r\n`);
    }
    expect(readinessChecks).toBe(afterEntry);
    expect(observed.typed).toHaveLength(1);
    expect(observed.confirmed).toBe(1);
  } finally {
    instruction.dispose();
  }
});

test("an initial prompt confirms on a ready screen and nothing is written", async () => {
  const observed = { typed: [] as string[], confirmed: 0 };
  const instruction = new LaunchInstruction(
    {
      instruction: "Explain the dashboard\nwith a second line",
      initialPrompt: true,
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
  try {
    await instruction.write(
      "\u001b[?2026h\u001b[2J\u001b[HDo you trust this workspace?\r\n\u001b[?2026l",
    );
    await instruction.firstScreen;
    expect(observed).toEqual({ typed: [], confirmed: 0 });
    await instruction.write(idleComposer);
    expect(observed).toEqual({ typed: [], confirmed: 1 });
  } finally {
    instruction.dispose();
  }
});
