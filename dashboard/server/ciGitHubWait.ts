// CI projections keep their existing unavailable results for background
// consumers. An authenticated CI read also carries any provider wait through
// those projections, so the boundary can report the wait to that reader.
import { AsyncLocalStorage } from "node:async_hooks";
import {
  GitHubAcquisitionHeld,
  askGitHubArchive,
  readGitHubActions,
} from "../../Distribution/src/skills/dough-execute-plan/scripts/ci-github-actions.mjs";

const ciWait = new AsyncLocalStorage<{ until?: number }>();

export async function withCiGitHubWait<T>(read: () => Promise<T>): Promise<T> {
  const wait: { until?: number } = {};
  const result = await ciWait.run(wait, read);
  if (wait.until !== undefined) {
    // Whole-second retry times are rounded up. If the wait lapsed while
    // assembling the result, a short retry still lets the page read again.
    throw new GitHubAcquisitionHeld(
      Math.max(1, Math.ceil((wait.until - performance.now()) / 1_000)),
    );
  }
  return result;
}

async function observeWait<T>(read: Promise<T>): Promise<T> {
  try {
    return await read;
  } catch (error) {
    const wait = ciWait.getStore();
    if (wait !== undefined && error instanceof GitHubAcquisitionHeld) {
      wait.until = Math.max(
        wait.until ?? 0,
        performance.now() + error.waitSeconds * 1_000,
      );
    }
    throw error;
  }
}

export const readCiGitHubActions: typeof readGitHubActions = (args, signal) =>
  observeWait(readGitHubActions(args, signal));

export const readCiGitHubArchive: typeof askGitHubArchive = (args, signal) =>
  observeWait(askGitHubArchive(args, signal));
