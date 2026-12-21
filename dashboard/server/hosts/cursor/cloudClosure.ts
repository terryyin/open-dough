// After the installed integrate of a finished execution, the closure wrap-up
// publishes from that same workspace. CI this machine never armed is
// unavailable and is not a success. A stop leaves Done unpublished.
import { execFile } from "node:child_process";
import path from "node:path";
import { coverageGap } from "../../../../Distribution/src/skills/dough-execute-plan/scripts/execution-increment-observation.mjs";
import { defaultGitOutputLimit, runGit } from "../../gitRunner.ts";

export type CursorCloudClosure = {
  readonly publishedSha: string;
  readonly coverage: "unavailable";
  readonly success: false;
};

type Ran = {
  readonly code: number;
  readonly stdout: string;
  readonly stderr: string;
};

export function runNode(args: readonly string[], cwd: string): Promise<Ran> {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [...args],
      { cwd, encoding: "utf8", maxBuffer: defaultGitOutputLimit },
      (error, stdout, stderr) => {
        const code =
          error && typeof error.code === "number" ? error.code : error ? 1 : 0;
        resolve({ code, stdout, stderr });
      },
    );
  });
}

async function git(
  workspace: string,
  args: readonly string[],
): Promise<string> {
  const { stdout } = await runGit([...args], {
    cwd: workspace,
    maxBuffer: defaultGitOutputLimit,
  });
  return stdout.trim();
}

export async function publishCursorCloudClosure(
  checkout: string,
  workspace: string,
  identity: string,
  branch: string,
  targetRef: string,
): Promise<
  { readonly closure: CursorCloudClosure } | { readonly error: string }
> {
  const installed = (skill: string, script: string) =>
    path.join(checkout, ".agents", "skills", skill, "scripts", script);
  try {
    const completed = await runNode(
      [
        installed("dough-product-backlog", "product-backlog.mjs"),
        "complete",
        "--identity",
        identity,
      ],
      workspace,
    );
    if (completed.code !== 0)
      return { error: completed.stderr || completed.stdout };
    await git(workspace, ["add", "--all"]);
    await git(workspace, ["commit", "-q", "-m", "close the story"]);
    await git(workspace, [
      "push",
      "--quiet",
      "origin",
      `HEAD:refs/heads/${branch}`,
    ]);
    const tip = await git(workspace, ["rev-parse", "HEAD"]);
    const published = await runNode(
      [
        installed("dough-execute-plan", "history-preserving-publication.mjs"),
        "integrate",
        "--workspace",
        workspace,
        "--published-tip",
        tip,
        "--branch",
        branch,
        "--target-ref",
        targetRef,
        "--supplier-identity",
        identity,
      ],
      workspace,
    );
    if (published.code !== 0)
      return { error: published.stderr || published.stdout };
    const parsed = JSON.parse(published.stdout) as { acceptedSha?: unknown };
    if (typeof parsed.acceptedSha !== "string")
      return { error: published.stdout };
    const gap = coverageGap("this machine never armed a CI observer");
    if (gap.pendingCi !== "unobserved" || gap.state !== "unobserved")
      return { error: "CI coverage was already armed" };
    return {
      closure: {
        publishedSha: parsed.acceptedSha,
        coverage: "unavailable",
        success: false,
      },
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}
