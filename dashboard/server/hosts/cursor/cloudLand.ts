// When a hosted run is finished and its branch is on origin, create an owned
// workspace there and run the installed integrate onto trunk once. Execution
// then publishes its closure from that same workspace. A second observation
// does nothing. This does not merge a pull request or write Done itself.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { configureAgentAuthorship } from "../../../../Distribution/src/skills/dough-execute-plan/scripts/workspace-agent-authorship.mjs";
import { agentIdentity } from "../../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import type { LaunchRecord } from "../../../src/agentLaunch.ts";
import { isCursorCloudSession } from "../../../src/hostSession.ts";
import { defaultGitOutputLimit, runGit } from "../../gitRunner.ts";
import { localFolder } from "../../localFolder.ts";
import { machineDocumentAt } from "../../machineHome.ts";
import { configuredProject } from "../../projectConfiguration.ts";
import { readCursorCloudAgent } from "./cloud.ts";
import {
  publishCursorCloudClosure,
  runNode,
  type CursorCloudClosure,
} from "./cloudClosure.ts";

const receiptName = "cursor-cloud-lands.json";
const targetRef = "refs/heads/main";
const running = new Set<string>();

export type CursorCloudLand = {
  readonly sessionId: string;
  readonly publishedTip: string;
  readonly branch: string;
  readonly targetRef: typeof targetRef;
  readonly acceptedSha: string;
  readonly closure?: CursorCloudClosure;
};

type Receipt = {
  readonly integrations: readonly CursorCloudLand[];
  readonly looks: number;
  readonly lastError?: string;
};

export function cursorCloudLands(home?: string): readonly CursorCloudLand[] {
  return readReceipt(home).integrations;
}

export function cursorCloudLandLooks(home?: string): number {
  return readReceipt(home).looks;
}

export function landFinishedRefinements(
  records: readonly LaunchRecord[],
): void {
  for (const record of records) void landOne(record).catch(() => undefined);
}

function receiptPath(home?: string): string {
  return machineDocumentAt(receiptName, home);
}

function readReceipt(home?: string): Receipt {
  try {
    const parsed = JSON.parse(
      readFileSync(receiptPath(home), "utf8"),
    ) as Receipt;
    return {
      integrations: Array.isArray(parsed.integrations)
        ? parsed.integrations
        : [],
      looks: typeof parsed.looks === "number" ? parsed.looks : 0,
      ...(parsed.lastError === undefined
        ? {}
        : { lastError: parsed.lastError }),
    };
  } catch {
    return { integrations: [], looks: 0 };
  }
}

function writeReceipt(receipt: Receipt): void {
  const file = receiptPath();
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(receipt)}\n`);
}

function recorded(id: string): boolean {
  return readReceipt().integrations.some((land) => land.sessionId === id);
}

async function landOne(record: LaunchRecord): Promise<void> {
  const workflow = record.request.workflow;
  if (workflow !== "refinement" && workflow !== "execution") return;
  if (!isCursorCloudSession(record.session)) return;
  const id = record.session.sessionId;
  if (running.has(id)) return;
  if (recorded(id)) {
    const current = readReceipt();
    writeReceipt({ ...current, looks: current.looks + 1 });
    return;
  }
  running.add(id);
  const project = configuredProject(record.request.source);
  try {
    if (project === undefined || recorded(id)) return;
    const agent = await readCursorCloudAgent(id, AbortSignal.timeout(10_000));
    const branch = agent?.status === "FINISHED" ? agent.branch : undefined;
    if (branch === undefined) return;
    const checkout = localFolder(project.localPath).path;
    const tip = await providerTip(checkout, branch);
    if (tip === undefined) return;
    const integrated = await integrateOwned(
      checkout,
      id,
      branch,
      tip,
      workflow,
      record.request.identity,
    );
    if (integrated === undefined) return;
    const current = readReceipt();
    writeReceipt({
      looks: current.looks + 1,
      integrations: [
        ...current.integrations,
        {
          sessionId: id,
          publishedTip: tip,
          branch,
          targetRef,
          acceptedSha: integrated.acceptedSha,
          ...(integrated.closure === undefined
            ? {}
            : { closure: integrated.closure }),
        },
      ],
    });
  } finally {
    running.delete(id);
  }
}

async function providerTip(
  checkout: string,
  branch: string,
): Promise<string | undefined> {
  const git = { cwd: checkout, maxBuffer: defaultGitOutputLimit };
  try {
    await runGit(
      [
        "fetch",
        "--quiet",
        "origin",
        `+refs/heads/${branch}:refs/remotes/origin/${branch}`,
      ],
      git,
    );
    const { stdout } = await runGit(
      ["rev-parse", "--verify", `refs/remotes/origin/${branch}`],
      git,
    );
    return stdout.trim();
  } catch {
    return undefined;
  }
}

async function integrateOwned(
  checkout: string,
  id: string,
  branch: string,
  tip: string,
  workflow: "refinement" | "execution",
  identity: string,
): Promise<
  | { readonly acceptedSha: string; readonly closure?: CursorCloudClosure }
  | undefined
> {
  const git = { cwd: checkout, maxBuffer: defaultGitOutputLimit };
  const workspace = path.join(
    checkout,
    ".worktrees",
    `cloud-land-${id.slice(-12)}`,
  );
  try {
    await runGit(["branch", "--force", branch, tip], git);
    await runGit(
      ["worktree", "add", "--detach", "--quiet", workspace, tip],
      git,
    );
    const author = agentIdentity("Yui");
    await configureAgentAuthorship(workspace, {
      agent: author.agent,
      email: author.email,
    });
    const script = path.join(
      checkout,
      ".agents",
      "skills",
      "dough-execute-plan",
      "scripts",
      "history-preserving-publication.mjs",
    );
    const ran = await runNode(
      [
        script,
        "integrate",
        "--workspace",
        workspace,
        "--published-tip",
        tip,
        "--branch",
        branch,
        "--target-ref",
        targetRef,
      ],
      workspace,
    );
    if (ran.code !== 0) {
      writeReceipt({ ...readReceipt(), lastError: ran.stderr || ran.stdout });
      return undefined;
    }
    const parsed = JSON.parse(ran.stdout) as { acceptedSha?: unknown };
    if (typeof parsed.acceptedSha !== "string") return undefined;
    if (workflow !== "execution") return { acceptedSha: parsed.acceptedSha };
    const closed = await publishCursorCloudClosure(
      checkout,
      workspace,
      identity,
      branch,
      targetRef,
    );
    if ("error" in closed) {
      writeReceipt({ ...readReceipt(), lastError: closed.error });
      return undefined;
    }
    return {
      acceptedSha: closed.closure.publishedSha,
      closure: closed.closure,
    };
  } catch (error) {
    writeReceipt({
      ...readReceipt(),
      lastError: error instanceof Error ? error.message : String(error),
    });
    return undefined;
  } finally {
    await runGit(["worktree", "remove", "--force", workspace], git).catch(
      () => undefined,
    );
  }
}
