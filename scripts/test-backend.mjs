// Dashboard Backend Test: the backend group's Vitest specs in Node
// (./dashboard-group-run.mjs).
import { runDashboardGroup } from "./dashboard-group-run.mjs";
import { backendGroup } from "../dashboard/test-support/support/browserTestGroups.mjs";

process.exitCode = await runDashboardGroup({
  group: backendGroup,
  vitestConfig: "backend.vitest.config.mts",
  engine: "node",
  name: "Dashboard Backend Test",
});
