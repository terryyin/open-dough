import { defineConfig } from "vitest/config";
import { useDisposableTestMachine } from "./test-support/support/disposableTestMachine.mjs";

useDisposableTestMachine();
process.env["NODE_DISABLE_COMPILE_CACHE"] = "1";

// A Node observer runs Playwright as a child and checks its lifecycle and records.
export default defineConfig({
  test: {
    include: ["dashboard/runner-tests/**/*.spec.ts"],
    environment: "node",
    maxWorkers: 2,
    globalSetup: [
      `${import.meta.dirname}/test-support/support/backendGlobalSetup.ts`,
    ],
  },
});
