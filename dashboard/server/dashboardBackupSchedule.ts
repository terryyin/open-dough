import type { BoundaryInstall } from "./localBoundary.ts";
import { installDashboardBackupMiddleware } from "./dashboardBackupBoundary.ts";
import { runDueDashboardBackup } from "./dashboardBackupSettings.ts";
import { repeatUntilStopped } from "./repeatingCheck.ts";

const backupCheckIntervalMs = 60_000;

export type DashboardBackupClock = {
  readonly now: () => Date;
  readonly wait?: (milliseconds: number, signal: AbortSignal) => Promise<void>;
};

export function dashboardBackupBoundary(
  clock: DashboardBackupClock = { now: () => new Date() },
): BoundaryInstall {
  return (middlewares, httpServer) => {
    const closeMiddleware = installDashboardBackupMiddleware(
      middlewares,
      httpServer,
    );
    const stop = new AbortController();
    const running = repeatUntilStopped(
      stop.signal,
      () => backupCheckIntervalMs,
      async () => {
        await runDueDashboardBackup(clock.now, stop.signal);
        return undefined;
      },
      clock.wait,
    );
    return async () => {
      closeMiddleware();
      stop.abort();
      await running;
    };
  };
}
