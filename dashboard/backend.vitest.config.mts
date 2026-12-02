import { defineConfig } from "vitest/config";
import { backendGroup } from "./test-support/support/browserTestGroups.mjs";
import { dashboardSpecFiles } from "./test-support/support/testFiles.mjs";
import { useDisposableTestHome } from "./test-support/support/runnerConfig.mjs";

useDisposableTestHome();

// Dashboard Backend Test: every backend spec, on Vitest in Node
// (../scripts/test-backend.mjs).
export default defineConfig({
  test: {
    include: dashboardSpecFiles(import.meta.dirname, [backendGroup.root]).map(
      (file) => `dashboard/${file}`,
    ),
    includeTaskLocation: true,
    environment: "node",
    globalSetup: [
      `${import.meta.dirname}/test-support/support/backendGlobalSetup.ts`,
    ],
  },
});
