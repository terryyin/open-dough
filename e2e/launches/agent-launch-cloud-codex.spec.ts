import {
  existsSync,
  readFileSync,
  realpathSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { nextAcceptedAttempt } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import {
  pressStoryStart,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import {
  keptLaunchRecords,
  launchStoreFile,
} from "../../dashboard/test-support/support/launchStore.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import {
  processRunning,
  readExitSignal,
  signal,
} from "../../dashboard/test-support/support/processGroup.ts";

test.use({ preparationHost: "codex" });

const thread = "aaaa1111-2222-4777-8666-000000112233";

// Only the cloud command is new. Keep the fixture's ordinary daemon and
// terminal executable in this same private bin directory.
test.beforeEach(async ({ codexProtocol, page, origin }) => {
  if (!codexProtocol) throw new Error("Missing Codex fixture");
  const executable = path.join(codexProtocol.binDir, "codex");
  renameSync(executable, `${executable}.cjs`);
  writeFileSync(
    executable,
    `#!/usr/bin/env node
if (process.argv[2] !== "exec") return require("./codex.cjs");
const fs = require("node:fs");
const home = require("node:os").homedir();
fs.appendFileSync(home + "/submitted", JSON.stringify({args:process.argv.slice(2), cwd:process.cwd(), pid:process.pid}) + "\\n");
console.log(JSON.stringify({type:"thread.started", thread_id:"${thread}"}));
if (fs.existsSync(home + "/refuse")) {
  console.log(JSON.stringify({type:"error", message:"Cloud turn refused"}));
  process.exitCode = 1;
} else {
  // Keep the CLI connected to a hosted turn until the dashboard closes.
  process.on("SIGTERM", () => {
    fs.writeFileSync(home + "/client.exited", "SIGTERM");
    process.exit(0);
  });
  fs.watch(home, () => {});
  console.log(JSON.stringify({type:"turn.started"}));
}
`,
    { mode: 0o755 },
  );
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: origin.revision("base"),
    repository: "terryyin/open-dough",
    follows: true,
  });
  await page.goto("/");
});

function soleSubmission(home: string) {
  const lines = readFileSync(path.join(home, "submitted"), "utf8")
    .trim()
    .split("\n");
  expect(lines).toHaveLength(1);
  return JSON.parse(lines.join("")) as {
    args: string[];
    cwd: string;
    pid: number;
  };
}

test("Cloud refinement starts once on the published story with no local assignment", async ({
  dashboard,
  page,
  origin,
}) => {
  const { card, dialog } =
    await test.step("Given I choose Codex Cloud for Story A's refinement", async () => {
      const card = storyCard(parts(page).backlog, "Story A");
      const dialog = await (
        await pressStoryStart(card, "refinement")
      ).chooseCloud();
      return { card, dialog };
    });
  await test.step("Then the dialog explains publication before Start", async () => {
    await expect(dialog.dialog).toContainText("Preparing");
    await expect(dialog.dialog).toContainText("origin");
  });
  await test.step("When I enter my instruction", async () => {
    await dialog.fillDraft("Keep all directions.");
  });
  const attempt = await test.step("And I press Start", async () => {
    const accepted = nextAcceptedAttempt(page);
    await dialog.start();
    return accepted;
  });
  await test.step("Then acceptance reports a launch without a local story publication", () => {
    expect(attempt).toMatchObject({
      worker: { step: "launch" },
      publication: { kind: "none" },
    });
  });
  await test.step("And the accepted thread appears on Story A", async () => {
    expect(await settledOutcome(dashboard, attempt.id)).toMatchObject({
      kind: "launched",
      session: { host: "codex", sessionId: thread },
    });
    await expect(card).toContainText("Codex Cloud");
  });
  const { args, pid } =
    await test.step("And the native cloud command ran once in the project", () => {
      const call = soleSubmission(dashboard.home);
      expect(realpathSync(call.cwd)).toBe(realpathSync(origin.project));
      return call;
    });
  const instruction =
    await test.step("And the command carried one JSON-mode prompt", () => {
      expect(args).toEqual(["exec", "--cloud", "--json", expect.any(String)]);
      return args[3];
    });
  await test.step("And the instruction names the skill, story and published base", () => {
    expect(instruction).toContain(`$dough-story-refinement ${queuedIdentity}`);
    expect(instruction).toContain("terryyin/open-dough");
    expect(instruction).toContain(origin.revision("base"));
  });
  await test.step("And my instruction travels without a local handoff", () => {
    expect(instruction).toContain("Keep all directions.");
    expect(instruction).not.toContain(dashboard.home);
    expect(instruction).not.toMatch(
      /localhost|127\.0\.0\.1|Established preparation/,
    );
  });
  await test.step("And the machine keeps one confirmed session for this story", () => {
    const session = { host: "codex", location: "cloud", sessionId: thread };
    expect(keptLaunchRecords(dashboard)).toEqual([
      expect.objectContaining({
        session: expect.objectContaining(session),
        request: expect.objectContaining({ identity: queuedIdentity }),
        firstInput: { state: "confirmed", instruction },
      }),
    ]);
  });
  await test.step("And the dashboard started no local assignment or reporter", async () => {
    expect((await origin.originGit("rev-parse", "main")).trim()).toBe(
      origin.revision("base"),
    );
    expect(existsSync(path.join(origin.project, ".worktrees"))).toBe(false);
    expect(
      existsSync(path.join(dashboard.home, ".open-dough/dashboard/reporting")),
    ).toBe(false);
  });
  await test.step("When I shut down the dashboard while Codex is still connected", () => {
    expect(processRunning(pid)).toBe(true);
    signal(dashboard.pid, "SIGTERM");
  });
  await test.step("Then the CLI exits and the hosted session remains recorded", async () => {
    const client = path.join(dashboard.home, "client");
    await expect.poll(() => readExitSignal(client)).toBe("SIGTERM");
    await expect.poll(() => processRunning(pid)).toBe(false);
    expect(keptLaunchRecords(dashboard)).toMatchObject([
      { session: { location: "cloud", sessionId: thread } },
    ]);
  });
});

test("Cloud refusal after thread creation leaves no confirmed session", async ({
  dashboard,
  page,
}) => {
  const card =
    await test.step("Given Codex will refuse Story A's first turn", () => {
      writeFileSync(path.join(dashboard.home, "refuse"), "");
      return storyCard(parts(page).backlog, "Story A");
    });
  const dialog =
    await test.step("When I choose Codex Cloud for refinement", async () =>
      (await pressStoryStart(card, "refinement")).chooseCloud());
  const attempt = await test.step("And I start it", async () => {
    const accepted = nextAcceptedAttempt(page);
    await dialog.start();
    return accepted;
  });
  await test.step("Then the card reports the refusal and no session was saved", async () => {
    expect(await settledOutcome(dashboard, attempt.id)).toMatchObject({
      kind: "failed",
    });
    await expect(card).toContainText("Cloud turn refused");
    expect(existsSync(launchStoreFile(dashboard))).toBe(false);
  });
});
