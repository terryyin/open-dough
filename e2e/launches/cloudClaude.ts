// Claude Code's side of a cloud journey: a controlled `claude --cloud` in
// front of the dashboard's ordinary synthetic `claude`, which takes every
// other command. It asks about each folder the developer has not trusted, and
// the hosted turn it starts goes on after it exits.
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { test as base } from "../../dashboard/test-support/support/preparationPage.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { restart } from "../../dashboard/test-support/responsiveRecovery.ts";
import type { DashboardServer } from "../../dashboard/test-support/support/dashboardServer.ts";
import {
  claudeCloudClient,
  claudeSubmissions,
  createdSessionOutput,
  trustQuestion,
} from "../../dashboard/test-support/support/claudeCloudClient.ts";
import { installHostedStart } from "./cloudHostedStart.ts";
import { installSubmissionCapture } from "./cloudSubmission.ts";

export { expect } from "../../dashboard/test-support/support/preparationPage.ts";

const trustedFolders = (home: string) => path.join(home, "trusted");
const submissionsFile = (home: string) => path.join(home, "submitted");

// Where the project's Claude cloud submissions always start from.
export const claudeSubmissionFolder = (home: string) =>
  path.join(
    realpathSync(home),
    ".open-dough/dashboard/cloud-submissions/claude/terryyin/open-dough/checkout",
  );

// What the developer's one visit to the folder leaves Claude Code with.
export function trustSubmissionFolder(home: string) {
  appendFileSync(trustedFolders(home), `${claudeSubmissionFolder(home)}\n`);
}

export const claudeCloudSubmissions = (home: string) =>
  claudeSubmissions(submissionsFile(home));

export const typedIntoClaude = (home: string) =>
  existsSync(path.join(home, "typed"))
    ? readFileSync(path.join(home, "typed"), "latin1")
    : "";

function installClaudeCloud(binDir: string, home: string, origin: string) {
  mkdirSync(binDir);
  installSubmissionCapture(binDir);
  installHostedStart(binDir, origin, "claude");
  const client = claudeCloudClient(
    submissionsFile(home),
    path.join(home, "typed"),
    `const home = ${JSON.stringify(home)};
const trusted = fs.existsSync(home + "/trusted")
  ? fs.readFileSync(home + "/trusted", "utf8").split("\\n") : [];
if (!trusted.includes(process.cwd())) {
  show(${JSON.stringify(trustQuestion("FOLDER"))}.replace("FOLDER", process.cwd()));
  stay();
} else {
  require("./capture-submission.cjs");
  const turn = "const receipt = require(" + JSON.stringify(__dirname + "/hosted-start.cjs") + ").start(process.argv[1]);" +
    "const fs = require('node:fs'); fs.writeFileSync('receipt', receipt); fs.renameSync('receipt', 'completed');";
  require("node:child_process").spawn(process.execPath, ["-e", turn, process.argv[3]],
    {cwd: home, detached: true, stdio: "ignore"}).unref();
  show(${JSON.stringify(createdSessionOutput())});
  process.exit(0);
}`,
  );
  // Every other command goes to the next `claude` on PATH.
  const [shebang = "", ...rest] = client.split("\n");
  writeFileSync(
    path.join(binDir, "claude"),
    `${shebang}
if (process.argv[2] !== "--cloud") {
  const others = process.env.PATH.split(":").filter((entry) => entry !== __dirname).join(":");
  const ran = require("node:child_process").spawnSync("claude", process.argv.slice(2),
    {stdio: "inherit", env: {...process.env, PATH: others}});
  process.exit(ran.status ?? 1);
}
${rest.join("\n")}`,
    { mode: 0o755 },
  );
}

// The Board of a project whose dashboard finds the controlled client first.
// `startAgain` starts the Dashboard again on the closed one's machine and
// address.
export const test = base.extend<{
  cloudProject: undefined;
  startAgain: () => Promise<void>;
}>({
  pathPrefix: async ({ origin }, use) => {
    const binDir = path.join(origin.machine, "cloud-bin");
    installClaudeCloud(
      binDir,
      path.join(origin.machine, "home"),
      origin.origin,
    );
    await use([binDir]);
  },
  cloudProject: [
    async ({ page, origin, dashboard }, use) => {
      await Promise.resolve(dashboard);
      await publishCommittedOrigin(page, {
        repoDir: origin.origin,
        revision: origin.revision("base"),
        repository: "terryyin/open-dough",
        follows: true,
      });
      await page.goto("/");
      await use(undefined);
    },
    { auto: true },
  ],
  startAgain: async ({ dashboard, origin, github }, use) => {
    const started: DashboardServer[] = [];
    await use(async () => {
      started.push(await restart(dashboard, origin, github));
    });
    for (const server of started) await server.close();
  },
});
