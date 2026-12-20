// The hosted side of a controlled cloud turn. A separate clone of the project,
// in an environment a cloud host signals, runs the start command that clone
// installs. Everything it starts with comes from the submitted prompt.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { agentNameOf } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";

// Where a hosted turn works, under the dashboard machine's home.
const cloneFolder = "hosted";
const workspaceFolder = ".worktrees/example";
export const hostedClone = (home: string) => path.join(home, cloneFolder);
export const hostedWorkspace = (home: string) =>
  path.join(hostedClone(home), workspaceFolder);
export const hostedBranch = "exec/example";

// What tells an installed command that a cloud host runs it.
export const hostSignal = { CODEX_ENVIRONMENT_ID: "env-example" };
const hostedHosts = {
  codex: { signal: hostSignal, skills: ".agents/skills/" },
  claude: { signal: { CLAUDE_CODE_REMOTE: "true" }, skills: ".claude/skills/" },
};

// The agent holding the one assignment the hosted start published.
export async function hostedAgent(origin: StartOrigin) {
  const [profile, ...others] = await origin.takenProfiles();
  const name = agentNameOf(profile?.["agent"]);
  if (!name || others.length > 0)
    throw new Error("Expected one hosted assignment with its agent");
  return name;
}

export function installHostedStart(
  binDir: string,
  origin: string,
  host: keyof typeof hostedHosts = "codex",
) {
  const { signal, skills } = hostedHosts[host];
  writeFileSync(
    path.join(binDir, "hosted-start.cjs"),
    `const { execFileSync, spawnSync } = require("node:child_process");
const hosted = require("node:os").homedir() + "/${cloneFolder}";
exports.start = (prompt) => {
  const [command] = prompt.split("\\n", 1);
  const [skill, identity, ...selected] = command.split(" ");
  const part = (pattern) => (pattern.exec(prompt) ?? [""])[0];
  // The prompt's own argument reaches the command through a shell, as a
  // hosted agent would run it.
  const argument = part(/--hosted-start '[^']*'/);
  const publisher = part(/(?<=publisher ID )[\\w.-]+(?=\\.)/);
  const repository = part(/(?<=GitHub origin is )[\\w./-]+/);
  const github = "https://github.com/" + repository + ".git";
  const target = part(/(?<=freshly fetched origin\\/)\\S+/);
  const git = (...args) => execFileSync("git", args, {stdio:"pipe"});
  git("clone", "--quiet", ${JSON.stringify(origin)}, hosted);
  git("-C", hosted, "config", "user.name", "Cloud Developer");
  git("-C", hosted, "config", "user.email", "cloud@example.test");
  git("-C", hosted, "remote", "set-url", "origin", github);
  git("-C", hosted, "config", ${JSON.stringify(`url.${origin}.insteadOf`)}, github);
  const scripts = "${skills}" + skill.slice(1) + "/scripts/";
  const workflow = skill === "$dough-execute-plan"
    ? ["execution-start.mjs", "start", "--repository", hosted,
       "--publisher-id", publisher, ...selected, "--workspace-authorized"]
    : ["preparation-assignment.mjs", "start", "--repository", hosted];
  const args = [process.execPath, scripts + workflow[0], ...workflow.slice(1),
    "--workspace", hosted + "/${workspaceFolder}", "--branch", "${hostedBranch}",
    "--identity", identity, "--remote", "origin", "--target", target,
    "--host", "${host}", "--push-authorized"];
  const quoted = args.map((arg) => "'" + arg.replaceAll("'", "'\\\\''") + "'");
  const ran = spawnSync("sh", ["-c", [...quoted, argument].join(" ")], {
    cwd: hosted, encoding: "utf8",
    env: {...process.env, ...${JSON.stringify(signal)}},
  });
  return ran.stdout || JSON.stringify({ok: false, stderr: ran.stderr});
};
`,
  );
}
