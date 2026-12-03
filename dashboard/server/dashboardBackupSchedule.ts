import type { BoundaryInstall } from "./localBoundary.ts";
import { installDashboardBackupMiddleware } from "./dashboardBackupBoundary.ts";
import { runDueDashboardBackup } from "./dashboardBackupSettings.ts";
import { repeatUntilStopped } from "./repeatingCheck.ts";

const backupCheckIntervalMs = 60_000;

export function dashboardBackupBoundary(): BoundaryInstall {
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
        await runDueDashboardBackup(() => new Date());
        return undefined;
      },
    );
    return async () => {
      closeMiddleware();
      stop.abort();
      await running;
    };
  };
}
