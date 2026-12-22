// The newer-version notice as a reader meets it, and the deployment a case
// serves to the page holding it.
import { expect, onTestFinished, vi } from "vitest";
import { page } from "vitest/browser";
import type { DeploymentSource } from "../../src/deploymentSource.ts";
import { checkIntervalMs } from "../../src/revisionCheckSchedule.ts";
import { activateButton } from "../page-objects/activateButton.ts";

const status = page
  .getByRole("status")
  .filter({ hasText: "A newer Dashboard version is available" });
const refresh = page.getByRole("button", { name: "Refresh", exact: true });

export const newerVersionNotice = {
  status,
  refresh: () => activateButton(refresh),
  async showsOnce() {
    await expect.element(status).toBeVisible();
    await expect
      .element(status.getByRole("button", { name: "Refresh", exact: true }))
      .toBeVisible();
    expect(status.elements()).toHaveLength(1);
  },
  async isAbsent() {
    await expect.element(status).not.toBeInTheDocument();
    await expect.element(refresh).not.toBeInTheDocument();
  },
};

// The deployment a case's page was loaded from, and one deployed after it.
export const loaded = "a1".repeat(20);
export const later = "b2".repeat(20);

// What the case serves at a check: an identity now or later, a failure, or no
// answer.
type Served = string | Promise<string> | Error | undefined;

// A page loaded from the deployment `identity`, with the page's clock held by the case.
export function servedDeployment(identity: string | undefined) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  let served: Served = identity ?? "";
  let checks = 0;
  const reload = vi.fn();
  const deployment: DeploymentSource = {
    loaded: identity,
    readServed: () => {
      checks += 1;
      if (served === undefined) return new Promise(() => {});
      return served instanceof Error
        ? Promise.reject(served)
        : Promise.resolve(served);
    },
    reload,
  };
  return {
    deployment,
    reload,
    checks: () => checks,
    // Each later check is answered with `answer`.
    serves(answer: Served) {
      served = answer;
    },
    pass: (milliseconds: number) => vi.advanceTimersByTimeAsync(milliseconds),
    // The page has asked `count` times without any of its pace passing.
    async hasAskedAtOnce(count: number) {
      await letPageSettle();
      await vi.advanceTimersByTimeAsync(0);
      expect(checks).toBe(count);
    },
    // Time passes until the page has asked once more, which it does only once
    // an earlier check has settled without a newer version.
    async untilNextCheck() {
      const before = checks;
      await expect
        .poll(async () => {
          if (checks === before)
            await vi.advanceTimersByTimeAsync(checkIntervalMs);
          return checks;
        })
        .toBeGreaterThan(before);
    },
  };
}

// Long enough for React to act on what the page was just told.
export async function letPageSettle() {
  for (let paint = 0; paint < 3; paint += 1)
    await new Promise((painted) => requestAnimationFrame(painted));
}
