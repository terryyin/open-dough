import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { startIncidentLifecycle } from "../../server/incidentLifecycle.ts";
import { withRestoredEnv } from "../../test-support/support/testEnv.ts";

export async function withIncidentLifecycle(
  run: (close: () => Promise<void>) => Promise<void>,
): Promise<void> {
  const home = mkdtempSync(path.join(tmpdir(), "dough-incidents-"));
  const restoreEnv = withRestoredEnv({ HOME: home });
  const close = startIncidentLifecycle();
  try {
    await run(close);
  } finally {
    try {
      await close();
    } finally {
      restoreEnv();
      rmSync(home, { recursive: true, force: true });
    }
  }
}
