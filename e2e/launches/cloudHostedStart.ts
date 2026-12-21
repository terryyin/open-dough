// The hosted side of a controlled cloud turn. A separate clone of the project,
// in an environment a cloud host signals, runs the start command that clone
// installs. Everything it starts with comes from the submitted prompt.
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { commitDeclaredRevision } from "../../Distribution/tests/support/repository-fixture.mjs";
import type { RevisionFacts } from "../../Distribution/tests/support/repositoryTestData.mjs";
import { agentNameOf } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";

// Where a hosted turn works, under the dashboard machine's home.
const cloneFolder = "hosted";
const workspaceFolder = ".worktrees/example";
export const hostedClone = (home: string) => path.join(home, cloneFolder);
export const hostedWorkspace = (home: string) =>
  path.join(hostedClone(home), workspaceFolder);
export const hostedBranch = "exec/example";
const hostedDeveloper = {
  name: "Cloud Developer",
  email: "cloud@example.test",
};

// Commits `revision` in the hosted workspace as the clone's own developer.
export const commitHosted = (home: string, revision: RevisionFacts) =>
  commitDeclaredRevision(hostedWorkspace(home), revision, hostedDeveloper);

// What tells an installed command that a cloud host runs it.
const hostedHosts = {
  codex: {
    signal: { CODEX_ENVIRONMENT_ID: "env-example" },
    skills: ".agents/skills/",
  },
  claude: { signal: { CLAUDE_CODE_REMOTE: "true" }, skills: ".claude/skills/" },
};

export type HostedHost = keyof typeof hostedHosts;

// Runs what the hosted clone installed for `host`, in that host's environment
// and a home of its own, and answers the result it prints.
export function hostedCommands(home: string, host: HostedHost = "codex") {
  const { signal, skills } = hostedHosts[host];
  const clone = hostedClone(home);
  const ownHome = path.join(home, "hosted-home");
  mkdirSync(ownHome);
  const hosted = (env: NodeJS.ProcessEnv = process.env) => ({
    ...env,
    HOME: ownHome,
    ...signal,
  });
  const installed = (skill: string, script: string) =>
    path.join(clone, skills, skill, "scripts", script);
  const node = (args: readonly string[], env = hosted()) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, args, {
      cwd: clone,
      encoding: "utf8",
      env,
    });
    const printed = stdout.trim().replace(/^CI_OBSERVER(_RESULT)? /, "");
    if (printed === "")
      throw new Error(`${args.join(" ")} printed nothing: ${stderr}`);
    return { ok: status === 0, result: JSON.parse(printed) as unknown };
  };
  return {
    hosted,
    installed,
    node,
    run: (
      skill: string,
      script: string,
      args: readonly string[],
      env = hosted(),
    ) => node([installed(skill, script), ...args], env),
  };
}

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
  git("-C", hosted, "config", "user.name", "${hostedDeveloper.name}");
  git("-C", hosted, "config", "user.email", "${hostedDeveloper.email}");
  git("-C", hosted, "remote", "set-url", "origin", github);
  git("-C", hosted, "config", ${JSON.stringify(`url.${origin}.insteadOf`)}, github);
  const scripts = "${skills}" + skill.slice(1) + "/scripts/";
  const workflow = skill.slice(1) === "dough-execute-plan"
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
