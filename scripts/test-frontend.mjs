// Dashboard Frontend Test: the frontend group's mounted Vitest specs in
// Chromium (./dashboard-group-run.mjs).
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runDashboardGroup } from "./dashboard-group-run.mjs";
import { frontendGroup } from "../dashboard/test-support/support/browserTestGroups.mjs";

// Keep the temporary hosted observation beside the per-run directories so
// the existing frontend artifact step keeps its evidence after a passing run.
if (
  !process.env.OPEN_DOUGH_FRONTEND_SOCKET_EVIDENCE &&
  process.env.GITHUB_ACTIONS === "true"
) {
  const results = new URL(
    "../dashboard/frontend-tests/test-results/",
    import.meta.url,
  );
  mkdirSync(results, { recursive: true });
  process.env.OPEN_DOUGH_FRONTEND_SOCKET_EVIDENCE = fileURLToPath(
    new URL("frontend-socket-evidence.jsonl", results),
  );
}

process.exitCode = await runDashboardGroup({
  group: frontendGroup,
  vitestConfig: "frontend.vitest.config.mts",
  engine: "mounted-chromium",
  name: "Dashboard Frontend Test",
});
