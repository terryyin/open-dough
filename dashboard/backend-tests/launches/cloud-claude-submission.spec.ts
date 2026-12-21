// What each way `claude --cloud` can end means for the launch: one confirmed
// session, a definite failure, or a start only claude.ai can settle. The
// folder it runs in is in ./cloud-claude-folder.spec.ts.
import { existsSync } from "node:fs";
import { beforeEach, expect, test, vi } from "vitest";
import { keptRecords } from "../../server/launchRecordStore.ts";
import {
  createdSessionOutput,
  hostedSession,
  hostedSessionUrl,
} from "../../test-support/support/claudeCloudClient.ts";
import {
  claudeCloudCase,
  printing,
  printingAfterTheWaitEnds,
  printingUntilTheWaitEnds,
} from "../support/claudeCloudCase.ts";
import { source } from "../support/cloudSubmissionCase.ts";
import { hostedStartIn } from "../support/hostedStartIn.ts";

let machine: Awaited<ReturnType<typeof claudeCloudCase>>;
beforeEach(async () => {
  machine = await claudeCloudCase();
});

const created = createdSessionOutput();

test.each([
  ["in one piece", printing(created)],
  [
    "byte by byte",
    `for (const byte of Buffer.from(${JSON.stringify(created)})) fs.writeSync(1, Buffer.from([byte]));
process.exit(0);`,
  ],
  [
    "wrapped over lines",
    printing(
      createdSessionOutput(
        `${hostedSessionUrl.slice(0, 40)}\r\n${hostedSessionUrl.slice(40)}?from=cli&m=0`,
      ),
    ),
  ],
  ["and then failed", printing(created, 1)],
  ["and then never left", printingUntilTheWaitEnds(created)],
  ["and read after the wait ended", printingAfterTheWaitEnds(created)],
])("a created session printed %s is kept once", async (...[, act]) => {
  vi.stubEnv("GIT_INDEX_FILE", machine.inMachine("another-index"));
  machine.installClaude(act);

  expect(await machine.start().settled).toMatchObject({ kind: "launched" });

  const [submission, ...others] = machine.submissions();
  expect(others).toEqual([]);
  expect(submission).toMatchObject({
    args: ["--cloud", expect.stringMatching(/^\/dough-story-refinement /)],
    gitVariables: [],
  });
  expect(await machine.sessions()).toEqual([
    {
      host: "claude",
      location: "cloud",
      sessionId: hostedSession,
      name: expect.stringContaining("Refinement") as string,
      url: hostedSessionUrl,
    },
  ]);
  await expect.poll(() => existsSync(machine.folder)).toBe(false);
  expect(machine.typed()).toBe("");
});

test("a created session's record names the launch its instruction carries", async () => {
  machine.installClaude(printing(created));

  await machine.start().settled;

  const { input } = hostedStartIn(machine.submissions()[0]?.args[1] ?? "");
  expect(input?.launch).toEqual(expect.any(String));
  expect(await keptRecords(source.id)).toMatchObject([
    { hostedLaunch: { id: input?.launch } },
  ]);
});

test("a refusal before any session explains itself and saves nothing", async () => {
  machine.installClaude(
    printing(
      `\u001b[31mError: Not\u001b[12Glogged in.\r\n${"x".repeat(900)}`,
      1,
    ),
  );

  const outcome = await machine.start().settled;

  expect(outcome).toMatchObject({ kind: "failed", reason: "refused" });
  const { explanation } = outcome as { explanation: string };
  expect(explanation).toContain("nothing was submitted");
  expect(explanation).not.toMatch(/\p{Cc}/u);
  expect(explanation.length).toBeLessThan(500);
  expect(await machine.sessions()).toEqual([]);
  await expect.poll(() => existsSync(machine.folder)).toBe(false);
});

test("a refusal names what Claude Code said", async () => {
  machine.installClaude(printing("Error: Not logged in.\r\n", 1));

  expect(await machine.start().settled).toMatchObject({
    explanation: expect.stringContaining("Error: Not logged in.") as string,
  });
});

test("a machine without Claude Code is told so", async () => {
  expect(await machine.start().settled).toMatchObject({
    kind: "failed",
    reason: "not-installed",
  });
  expect(await machine.sessions()).toEqual([]);
  await expect.poll(() => existsSync(machine.folder)).toBe(false);
});

const elsewhere = (url: string) => printing(createdSessionOutput(url));
test.each([
  ["prints nothing", "unconfirmed", printing("")],
  [
    "names no address",
    "unconfirmed",
    printing("Created cloud session: Story A\r\n"),
  ],
  [
    "names no address and fails",
    "unconfirmed",
    printing("Created cloud session: Story A\r\n", 1),
  ],
  [
    "prints another site's address",
    "unconfirmed",
    elsewhere(`https://claude.ai.example.com/code/${hostedSession}`),
  ],
  [
    "prints an unencrypted address",
    "unconfirmed",
    elsewhere(`http://claude.ai/code/${hostedSession}`),
  ],
  [
    "prints an address of no session",
    "unconfirmed",
    elsewhere(`https://claude.ai/code/${hostedSession}/../../login`),
  ],
  [
    "says nothing until the wait ends",
    "timed-out",
    printingUntilTheWaitEnds(""),
  ],
  [
    "has printed half its address when the wait ends",
    "timed-out",
    printingUntilTheWaitEnds(
      `Created cloud session: A\r\nView: ${hostedSessionUrl.slice(0, -5)}`,
    ),
  ],
])(
  "a client that %s leaves the start uncertain",
  async (...[, reason, act]) => {
    machine.installClaude(act);

    expect(await machine.start().settled).toMatchObject({
      kind: "uncertain",
      reason,
      explanation: expect.stringContaining(
        "Check https://claude.ai/code",
      ) as string,
    });

    expect(machine.submissions()).toHaveLength(1);
    expect(await machine.sessions()).toEqual([]);
    await expect.poll(() => existsSync(machine.folder)).toBe(false);
  },
);
